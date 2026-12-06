"use server";
import { revalidatePath } from "next/cache";
import { isLang, type Lang } from "@/lib/i18n";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";
import { callGemini, geminiConfigured } from "@/lib/gemini";
import { DRAFT_SCHEMA, HHMM, REMIND_OPTIONS, REFINE_SCHEMA, refineSystemPrompt, MAX_TASKS, draftSystemPrompt, localNowLabel, localParts, localToUtc, localToday, parseDraft, safeTz, todayLocalToUtc, type DraftTask } from "@/lib/daily";

export type DraftResult =
  | { status: "ok"; checkinId: string; tasks: DraftTask[]; questions: string[]; reply: string; truncated: boolean }
  | { status: "empty"; reply: string }
  | { status: "error"; reason: "noKey" | "rate" | "failed" | "input"; detail?: string };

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
      maxOutputTokens: 4096,
    });
    draft = parseDraft(raw);
    if (!draft) console.error("[draftCheckin] unparsable model output:", raw.slice(0, 300));
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e);
    console.error("[draftCheckin] model call failed:", m);
    return { status: "error", reason: "failed", detail: m.slice(0, 120) };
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
  if (error || !data) {
    console.error("[draftCheckin] save failed:", error?.message);
    return { status: "error", reason: "failed" };
  }
  return { status: "ok", checkinId: data.id, tasks: draft.tasks, questions: draft.questions, reply: draft.reply, truncated: draft.truncated };
}

export type RefineResult =
  | { status: "ok"; tasks: DraftTask[]; questions: string[]; reply: string; intent: "edit" | "confirm" }
  | { status: "error"; reason: "noKey" | "failed" | "input" };

// Voice mode: the person speaks a change or an approval; returns the updated DRAFT only (nothing is saved here).
export async function refineDraft(lang: string, checkinId: string, current: DraftTask[], utterance: string): Promise<RefineResult> {
  const { supabase, lang: L, tz } = await session(lang);
  const said = String(utterance ?? "").trim().slice(0, 600);
  if (said.length < 2 || !/^[0-9a-f-]{36}$/i.test(checkinId) || !Array.isArray(current)) return { status: "error", reason: "input" };
  if (!geminiConfigured()) return { status: "error", reason: "noKey" };
  const cur = current.slice(0, MAX_TASKS).map((t) => ({
    title: String(t?.title ?? "").slice(0, 200),
    due_local: typeof t?.due_local === "string" && HHMM.test(t.due_local) ? t.due_local : null,
    suggested_due_local: null, suggested: false,
    remind_before_min: typeof t?.remind_before_min === "number" ? t.remind_before_min : null,
  }));
  try {
    const raw = await callGemini({
      system: refineSystemPrompt(L, localNowLabel(tz), cur),
      contents: [{ role: "user", parts: [{ text: said }] }],
      schema: REFINE_SCHEMA,
      maxOutputTokens: 4096,
    });
    const d = parseDraft(raw);
    if (!d) return { status: "error", reason: "failed" };
    await supabase.from("checkins").update({ drafted_tasks: d.tasks }).eq("id", checkinId).neq("status", "confirmed");
    return { status: "ok", tasks: d.tasks, questions: d.questions, reply: d.reply, intent: d.intent };
  } catch (e) {
    console.error("[refineDraft] failed:", e instanceof Error ? e.message : e);
    return { status: "error", reason: "failed" };
  }
}

export type ConfirmResult = { status: "ok"; count: number } | { status: "past"; index: number } | { status: "error" };

// Only after the person's explicit confirmation are tasks written.
export async function confirmCheckin(lang: string, checkinId: string, items: { title: string; due_local: string | null; remind_before_min?: number | null }[]): Promise<ConfirmResult> {
  const { supabase, userId, lang: L, tz } = await session(lang);
  if (!/^[0-9a-f-]{36}$/i.test(checkinId) || !Array.isArray(items)) return { status: "error" };
  const clean = items.slice(0, MAX_TASKS).map((t) => ({
    title: String(t?.title ?? "").trim().slice(0, 200),
    due_local: typeof t?.due_local === "string" && HHMM.test(t.due_local) ? t.due_local : null,
    remind: typeof t?.remind_before_min === "number" && REMIND_OPTIONS.includes(t.remind_before_min) ? t.remind_before_min : null,
  })).filter((t) => t.title);
  if (clean.length === 0) return { status: "error" };

  const { data: chk } = await supabase.from("checkins").select("id,status").eq("id", checkinId).maybeSingle();
  if (!chk || chk.status === "confirmed") return { status: "error" };

  const { data: st } = await supabase.from("checkin_settings").select("remind_before_min").maybeSingle();
  const remind = st?.remind_before_min ?? 15;
  const now = Date.now();
  const rows = clean.map((t) => ({ title: t.title, due_at: t.due_local ? todayLocalToUtc(t.due_local, tz, now) : null, remind: t.remind ?? remind }));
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
    goal_id: goal!.id, title: r.title, position: base + i, due_at: r.due_at, ...(r.due_at ? { remind_before_min: r.remind } : {}),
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

export type Decision = { id: string; action: "keep" | "done" | "tomorrow" | "time" | "drop"; time?: string };
export type ReviewResult = { status: "ok"; moved: number; done: number; dropped: number } | { status: "error" };

// The person decides what happens to every unfinished task. Nothing moves or disappears without their choice.
export async function applyReview(lang: string, decisions: Decision[]): Promise<ReviewResult> {
  const { supabase, lang: L, tz } = await session(lang);
  if (!Array.isArray(decisions) || decisions.length > 50) return { status: "error" };
  const ids = decisions.map((d) => String(d?.id ?? "")).filter((x) => /^[0-9a-f-]{36}$/i.test(x));
  if (ids.length === 0) return { status: "error" };
  const { data: steps } = await supabase.from("steps").select("id,due_at,done").in("id", ids);
  const byId = new Map((steps ?? []).map((s) => [s.id as string, s as { id: string; due_at: string | null; done: boolean }]));
  const now = Date.now();
  const t = localToday(tz, now);
  let moved = 0, done = 0, dropped = 0;
  for (const d of decisions) {
    const s = byId.get(String(d.id));
    if (!s || s.done) continue;
    if (d.action === "done") {
      if ((await supabase.from("steps").update({ done: true }).eq("id", s.id)).error) return { status: "error" };
      done++;
    } else if (d.action === "drop") {
      if ((await supabase.from("steps").delete().eq("id", s.id)).error) return { status: "error" };
      dropped++;
    } else if (d.action === "tomorrow" && s.due_at) {
      const p = localParts(new Date(s.due_at).getTime(), tz);
      const due = new Date(localToUtc(t.y, t.m, t.d + 1, p.hh, p.mm, tz)).toISOString();
      if ((await supabase.from("steps").update({ due_at: due, snoozed_until: null }).eq("id", s.id)).error) return { status: "error" };
      moved++;
    } else if (d.action === "time" && typeof d.time === "string" && HHMM.test(d.time)) {
      const [hh, mm] = d.time.split(":").map(Number);
      let at = localToUtc(t.y, t.m, t.d, hh, mm, tz);
      if (at <= now) at = localToUtc(t.y, t.m, t.d + 1, hh, mm, tz); // already passed today: tomorrow at that time
      if ((await supabase.from("steps").update({ due_at: new Date(at).toISOString(), snoozed_until: null }).eq("id", s.id)).error) return { status: "error" };
      moved++;
    }
  }
  await supabase.from("checkins").update({ status: "confirmed", replied_at: new Date().toISOString() }).eq("kind", "evening").eq("status", "sent");
  revalidatePath(`/${L}/app`); revalidatePath(`/${L}/app/today`);
  return { status: "ok", moved, done, dropped };
}
