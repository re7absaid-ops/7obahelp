"use server";
import { revalidatePath } from "next/cache";
import { isLang } from "@/lib/i18n";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";
import {
  buildGoalsContext, callGemini, geminiConfigured, parseRecovery, personaPrompt, RECOVERY_SCHEMA,
  type GeminiContent, type GoalForContext, type Recovery,
} from "@/lib/gemini";

export type ChatResult = { status: "ok" | "no_key" | "rate" | "error"; code?: string };
export type ProposeResult = { status: "ok"; proposal: Recovery } | { status: "no_key" | "rate" | "error"; code?: string };

const HOURLY_LIMIT = 30;

async function auth(fd: FormData) {
  const lang = String(fd.get("lang") ?? "ar");
  if (!isLang(lang) || !supabaseConfigured) throw new Error("not available");
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("unauthenticated");
  return { supabase, lang, userId: data.user.id };
}

async function underLimit(supabase: ReturnType<typeof createClient>, userId: string) {
  const since = new Date(Date.now() - 3600000).toISOString();
  const { count } = await supabase.from("companion_messages").select("id", { count: "exact", head: true })
    .eq("user_id", userId).eq("role", "user").gte("created_at", since);
  return (count ?? 0) < HOURLY_LIMIT;
}

async function loadGoals(supabase: ReturnType<typeof createClient>): Promise<GoalForContext[]> {
  const { data } = await supabase.from("goals").select("title,status,steps(title,done)").order("created_at", { ascending: false }).limit(10);
  return (data ?? []) as unknown as GoalForContext[];
}

export async function sendCompanionMessage(fd: FormData): Promise<ChatResult> {
  const { supabase, lang, userId } = await auth(fd);
  const text = String(fd.get("message") ?? "").trim().slice(0, 2000);
  if (!text) return { status: "error" };
  if (!geminiConfigured()) return { status: "no_key" };
  if (!(await underLimit(supabase, userId))) return { status: "rate" };

  const ins = await supabase.from("companion_messages").insert({ role: "user", content: text });
  if (ins.error) return { status: "error" };

  try {
    const { data: hist } = await supabase.from("companion_messages").select("role,content")
      .order("created_at", { ascending: false }).limit(20);
    const ordered = (hist ?? []).reverse();
    while (ordered.length && ordered[0].role !== "user") ordered.shift();
    const contents: GeminiContent[] = ordered.map((m) => ({ role: m.role === "user" ? "user" : "model", parts: [{ text: m.content }] }));
    const system = personaPrompt(lang, buildGoalsContext(await loadGoals(supabase)));
    const reply = await callGemini({ system, contents });
    await supabase.from("companion_messages").insert({ role: "assistant", content: reply.slice(0, 4000) });
    revalidatePath(`/${lang}/app/companion`);
    return { status: "ok" };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("companion error:", msg);
    return { status: "error", code: msg.slice(0, 90) };
  }
}

export async function clearCompanion(fd: FormData) {
  const { supabase, lang, userId } = await auth(fd);
  await supabase.from("companion_messages").delete().eq("user_id", userId);
  revalidatePath(`/${lang}/app/companion`);
}

export async function proposeRecovery(fd: FormData): Promise<ProposeResult> {
  const { supabase, lang, userId } = await auth(fd);
  const goalId = String(fd.get("goal_id") ?? "");
  if (!goalId) return { status: "error" };
  if (!geminiConfigured()) return { status: "no_key" };
  if (!(await underLimit(supabase, userId))) return { status: "rate" };

  const { data: goal } = await supabase.from("goals").select("title,note,status,steps(title,done)").eq("id", goalId).single();
  if (!goal) return { status: "error" };
  const g = goal as unknown as GoalForContext & { note: string | null };
  const done = g.steps.filter((s) => s.done).map((s) => s.title.slice(0, 80)).slice(0, 8).join(" | ");
  const pending = g.steps.filter((s) => !s.done).map((s) => s.title.slice(0, 80)).slice(0, 8).join(" | ");
  const ask = [
    `Goal: ${g.title.slice(0, 120)}`,
    g.note ? `Note: ${g.note.slice(0, 200)}` : "",
    `Status: ${g.status}`,
    `Done steps: ${done || "none"}`,
    `Pending steps: ${pending || "none"}`,
    "The person fell behind and wants to restart gently.",
    "Return a short warm message (no blame, 1 to 2 sentences) and 1 to 3 very small, concrete restart steps (each doable in 10 minutes or less, no overlap with done steps).",
  ].filter(Boolean).join("\n");

  try {
    const raw = await callGemini({
      system: personaPrompt(lang, ""),
      contents: [{ role: "user", parts: [{ text: ask }] }],
      schema: RECOVERY_SCHEMA,
      maxOutputTokens: 500,
    });
    const proposal = parseRecovery(raw);
    return proposal ? { status: "ok", proposal } : { status: "error", code: "bad_format" };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("recovery error:", msg);
    return { status: "error", code: msg.slice(0, 90) };
  }
}

// Applies a proposal the person explicitly accepted: adds the steps and marks the goal as moving.
export async function applyRecovery(fd: FormData): Promise<{ ok: boolean }> {
  const { supabase, lang } = await auth(fd);
  const goalId = String(fd.get("goal_id") ?? "");
  let steps: string[] = [];
  try { steps = JSON.parse(String(fd.get("steps") ?? "[]")); } catch { return { ok: false }; }
  steps = (Array.isArray(steps) ? steps : []).filter((s) => typeof s === "string").map((s) => s.trim().slice(0, 200)).filter(Boolean).slice(0, 3);
  if (!goalId || steps.length === 0) return { ok: false };

  const { data: last } = await supabase.from("steps").select("position").eq("goal_id", goalId).order("position", { ascending: false }).limit(1);
  const start = (last?.[0]?.position ?? -1) + 1;
  const rows = steps.map((title, i) => ({ goal_id: goalId, title, position: start + i }));
  const ins = await supabase.from("steps").insert(rows);
  if (ins.error) return { ok: false };
  await supabase.from("goals").update({ status: "moving" }).eq("id", goalId);
  revalidatePath(`/${lang}/app`);
  return { ok: true };
}
