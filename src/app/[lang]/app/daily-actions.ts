"use server";
import { revalidatePath } from "next/cache";
import { isLang, type Lang } from "@/lib/i18n";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";
import { callGemini, geminiConfigured } from "@/lib/gemini";
import { DRAFT_SCHEMA, HHMM, MAX_TASKS, draftSystemPrompt, localNowLabel, parseDraft, safeTz, todayLocalToUtc, type DraftTask } from "@/lib/daily";

export type DraftResult =
  | { status: "ok"; checkinId: string; tasks: DraftTask[]; questions: string[]; reply: string; truncated: boolean }
  | { status: "empty"; reply: string }
  | { status: "error"; reason: "noKey" | "rate" | "failed" | "input" };

const HOURLY_LIMIT = 20;

async function session(lang: string) {
  if (!isLang(lang) || !supabaseConfigured) throw new Error("not available");
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("unauthenticated");
  const { data: prof } = await supabase.from("profiles").select("timezone").eq("id", data.user.id).maybeSingle();
  return { supabase, userId: data.user.id, lang: lang as Lang, tz: safeTz(prof?.timezone as string | null) };
}

// Turn the person's free text into a DRAFT. Nothing is saved as a task here.
export async function draftCheckin(lang: string, text: string): Promise<DraftResult> {
  const { supabase, userId, lang: L, tz } = await session(lang);
  const reply = String(text ?? "").trim().slice(0, 1500);
  if (reply.length < 2) return { status: "error", reason: "input" };
  if (!geminiConfigured()) return { status: "error", reason: "noKey" };
  const since = new Date(Date.now() - 3600000).toISOString();
  const { count } = await supabase.from("checkins").select("id", { count: "exact", head: true }).gte("replied_at", since);
  if ((count ?? 0) >= HOURLY_LIMIT) return { status: "error", reason: "rate" };

  let draft;
  try {
    // Only the reply text goes to the model: no name, email or id
    const raw = await callGemini({
      system: draftSystemPrompt(L, localNowLabel(tz)),
      contents: [{ role: "user", parts: [{ text: reply }] }],
      schema: DRAFT_SCHEMA,
      maxOutputTokens: 900,
    });
    draft = parseDraft(raw);
  } catch {
    return { status: "error", reason: "failed" };
  }
  if (!draft) return { status: "error", reason: "failed" };
  if (draft.tasks.length === 0) return { status: "empty", reply: draft.reply || draft.questions[0] || "" };

  // If the scheduled question was sent, this reply answers it; otherwise it is a manual start
  const fields = { user_reply: reply, drafted_tasks: draft.tasks, replied_at: new Date().toISOString() };
  const { data: asked } = await supabase.from("checkins").select("id").eq("status", "sent").eq("kind", "morning")
    .gte("sent_at", new Date(Date.now() - 24 * 3600000).toISOString()).order("sent_at", { ascending: false }).limit(1).maybeSingle();
  const q = asked
    ? supabase.from("checkins").update({ ...fields, status: "replied" }).eq("id", asked.id).select("id").single()
    : supabase.from("checkins").insert({ ...fields, kind: "morning", status: "replied" }).select("id").single();
  const { data, error } = await q;
  if (error || !data) return { status: "error", reason: "failed" };
  return { status: "ok", checkinId: data.id, tasks: draft.tasks, questions: draft.questions, reply: draft.reply, truncated: draft.truncated };
}

export type ConfirmResult = { status: "ok"; count: number } | { status: "past"; index: number } | { status: "error" };

// Only after the person's explicit confirmation are tasks written.
export async function confirmCheckin(lang: string, checkinId: string, items: { title: string; due_local: string | null }[]): Promise<ConfirmResult> {
  const { supabase, userId, lang: L, tz } = await session(lang);
  if (!/^[0-9a-f-]{36}$/i.test(checkinId) || !Array.isArray(items)) return { status: "error" };
  const clean = items.slice(0, MAX_TASKS).map((t) => ({
    title: String(t?.title ?? "").trim().slice(0, 200),
    due_local: typeof t?.due_local === "string" && HHMM.test(t.due_local) ? t.due_local : null,
  })).filter((t) => t.title);
  if (clean.length === 0) return { status: "error" };

  const { data: chk } = await supabase.from("checkins").select("id,status").eq("id", checkinId).maybeSingle();
  if (!chk || chk.status === "confirmed") return { status: "error" };

  const { data: st } = await supabase.from("checkin_settings").select("remind_before_min").maybeSingle();
  const remind = st?.remind_before_min ?? 15;
  const now = Date.now();
  const rows = clean.map((t) => ({ title: t.title, due_at: t.due_local ? todayLocalToUtc(t.due_local, tz, now) : null }));
  const past = rows.findIndex((r) => r.due_at && new Date(r.due_at).getTime() <= now);
  if (past >= 0) return { status: "past", index: past };

  // One "daily" goal holds the days' tasks, so the existing reminders, snooze and email work as they are
  let { data: goal } = await supabase.from("goals").select("id").eq("category", "daily").maybeSingle();
  if (!goal) {
    const ins = await supabase.from("goals").insert({ title: L === "ar" ? "مهام اليوم" : "Today's tasks", category: "daily" }).select("id").single();
    if (ins.error || !ins.data) return { status: "error" };
    goal = ins.data;
  }
  const { data: last } = await supabase.from("steps").select("position").eq("goal_id", goal.id).order("position", { ascending: false }).limit(1);
  const base = (last?.[0]?.position ?? -1) + 1;
  const { error } = await supabase.from("steps").insert(rows.map((r, i) => ({
    goal_id: goal!.id, title: r.title, position: base + i, due_at: r.due_at, ...(r.due_at ? { remind_before_min: remind } : {}),
  })));
  if (error) return { status: "error" };
  await supabase.from("checkins").update({ status: "confirmed", drafted_tasks: clean }).eq("id", checkinId);
  revalidatePath(`/${L}/app`);
  return { status: "ok", count: rows.length };
}

export async function saveCheckinSettings(fd: FormData) {
  const { supabase, userId } = await session(String(fd.get("lang") ?? ""));
  const t = (k: string) => { const v = String(fd.get(k) ?? "").trim(); return HHMM.test(v) ? v : null; };
  const rb = Number(fd.get("remind_before_min"));
  const { error } = await supabase.from("checkin_settings").upsert({
    user_id: userId, morning_time: t("morning_time"), evening_time: t("evening_time"),
    remind_before_min: [0, 5, 10, 15, 30, 60].includes(rb) ? rb : 15,
    enabled: fd.get("enabled") === "on", updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}
