"use server";
import { revalidatePath } from "next/cache";
import { isLang, type Lang } from "@/lib/i18n";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";
import { callGemini, geminiConfigured, parseRecovery, personaPrompt, RECOVERY_SCHEMA } from "@/lib/gemini";

export type Reason = "low_energy" | "too_big" | "emergency" | "forgot";
export type HobatiProposal = {
  reason: Reason;
  message: string;
  addSteps: string[];
  moveCount: number;
  pause: boolean;
  ai: boolean;
};
export type HobatiResult = { status: "ok"; proposal: HobatiProposal } | { status: "error" };

const REASONS: Reason[] = ["low_energy", "too_big", "emergency", "forgot"];
const DAY = 86400000;
const HOURLY_LIMIT = 30;

type StepRow = { id: string; title: string; done: boolean; position: number; due_at: string | null };

async function ctx(fd: FormData) {
  const lang = String(fd.get("lang") ?? "ar");
  if (!isLang(lang) || !supabaseConfigured) throw new Error("not available");
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("unauthenticated");
  const reason = String(fd.get("reason") ?? "") as Reason;
  const goalId = String(fd.get("goal_id") ?? "");
  if (!REASONS.includes(reason) || !goalId) throw new Error("bad input");
  return { supabase, lang: lang as Lang, userId: data.user.id, reason, goalId };
}

// New due date: keeps the time of day, lands in the future (never marks anything "late")
function nextDue(due: string, minDays: number) {
  const t = new Date(due).getTime();
  const behind = Math.ceil((Date.now() - t) / DAY);
  const days = Math.max(minDays, behind);
  return new Date(t + days * DAY).toISOString();
}

function movesFor(reason: Reason, steps: StepRow[]) {
  const pending = steps.filter((s) => !s.done && s.due_at);
  if (reason === "emergency") return pending.map((s) => ({ id: s.id, due: nextDue(s.due_at!, 1) }));
  if (reason === "forgot") return pending.filter((s) => new Date(s.due_at!).getTime() < Date.now()).map((s) => ({ id: s.id, due: nextDue(s.due_at!, 0) }));
  return [];
}

const T = {
  ar: {
    five: (t: string) => `ابدأ بخمس دقائق فقط: ${t}`,
    fiveGeneric: "خمس دقائق فقط: افتح هدفك واكتب أصغر خطوة تالية",
    msgLow: "لا بأس، الطاقة تتغير. خطوة صغيرة اليوم تكفي",
    split: (t: string) => [`حدّد أول جزء صغير من: ${t}`, `أنجز هذا الجزء فقط`, `راجع ما أنجزته وحدّد الجزء التالي`],
    splitGeneric: ["حدّد أول جزء صغير من الهدف", "أنجز هذا الجزء فقط", "راجع ما أنجزته وحدّد الجزء التالي"],
    msgBig: "حين تكبر المهمة نقسمها حتى تصبح سهلة البدء",
    msgEmg: (n: number) => n > 0 ? `الظروف تحدث. نقلنا ${n} من خطوات هذا الهدف إلى موعد لاحق` : "الظروف تحدث. لا توجد خطوات مجدولة لنقلها، سنوقف الهدف مؤقتًا حتى تعود",
    msgForgot: (n: number) => n > 0 ? `لا مشكلة. نقلنا ${n} من الخطوات الفائتة إلى أقرب وقت مناسب` : "لا توجد خطوات فائتة في هذا الهدف",
  },
  en: {
    five: (t: string) => `Just five minutes: ${t}`,
    fiveGeneric: "Just five minutes: open your goal and write the smallest next step",
    msgLow: "That's fine, energy comes and goes. One small step today is enough",
    split: (t: string) => [`Pick the first small part of: ${t}`, "Do only that part", "Review what you did and pick the next part"],
    splitGeneric: ["Pick the first small part of the goal", "Do only that part", "Review what you did and pick the next part"],
    msgBig: "When a task grows, we split it until it is easy to start",
    msgEmg: (n: number) => n > 0 ? `Life happens. We moved ${n} of this goal's steps to a later time` : "Life happens. There are no scheduled steps to move, so we'll pause this goal until you're back",
    msgForgot: (n: number) => n > 0 ? `No problem. We moved ${n} missed steps to the nearest suitable time` : "There are no missed steps in this goal",
  },
};

export async function hobatiPropose(fd: FormData): Promise<HobatiResult> {
  try {
    const { supabase, lang, userId, reason, goalId } = await ctx(fd);
    const { data: goal } = await supabase.from("goals").select("title,note,steps(id,title,done,position,due_at)").eq("id", goalId).single();
    if (!goal) return { status: "error" };
    const steps = ((goal.steps ?? []) as StepRow[]).sort((a, b) => a.position - b.position);
    const next = steps.find((s) => !s.done)?.title.slice(0, 120);
    const t = T[lang];
    const p: HobatiProposal = { reason, message: "", addSteps: [], moveCount: 0, pause: false, ai: false };

    if (reason === "low_energy") {
      p.message = t.msgLow;
      p.addSteps = [next ? t.five(next) : t.fiveGeneric];
    } else if (reason === "too_big") {
      p.message = t.msgBig;
      p.addSteps = next ? t.split(next) : t.splitGeneric;
      if (geminiConfigured()) {
        const since = new Date(Date.now() - 3600000).toISOString();
        const { count } = await supabase.from("companion_messages").select("id", { count: "exact", head: true })
          .eq("user_id", userId).eq("role", "user").gte("created_at", since);
        if ((count ?? 0) < HOURLY_LIMIT) {
          try {
            const raw = await callGemini({
              system: personaPrompt(lang, ""),
              contents: [{ role: "user", parts: [{ text: [
                `Goal: ${String(goal.title).slice(0, 120)}`,
                `Next pending step: ${next ?? "none"}`,
                "The step is too big. Return a short warm message (no blame, 1 sentence) and exactly 3 smaller concrete steps that together replace it, each doable in 20 minutes or less.",
              ].join("\n") }] }],
              schema: RECOVERY_SCHEMA,
              maxOutputTokens: 500,
            });
            const r = parseRecovery(raw);
            if (r && r.steps.length) { p.message = r.message; p.addSteps = r.steps.slice(0, 3); p.ai = true; }
          } catch (e) { console.error("hobati ai fallback:", e instanceof Error ? e.message : e); }
        }
      }
    } else {
      const moves = movesFor(reason, steps);
      p.moveCount = moves.length;
      if (reason === "emergency") { p.message = t.msgEmg(moves.length); p.pause = moves.length === 0; }
      else p.message = t.msgForgot(moves.length);
    }
    return { status: "ok", proposal: p };
  } catch (e) {
    console.error("hobati propose:", e instanceof Error ? e.message : e);
    return { status: "error" };
  }
}

// Applies only after the person accepts. Date moves are recomputed here, never trusted from the client.
export async function hobatiApply(fd: FormData): Promise<{ ok: boolean }> {
  try {
    const { supabase, lang, reason, goalId } = await ctx(fd);
    const { data: goal } = await supabase.from("goals").select("id,steps(id,title,done,position,due_at)").eq("id", goalId).single();
    if (!goal) return { ok: false };
    const steps = ((goal.steps ?? []) as StepRow[]).sort((a, b) => a.position - b.position);

    let add: string[] = [];
    if (reason === "low_energy" || reason === "too_big") {
      try { add = JSON.parse(String(fd.get("steps") ?? "[]")); } catch { return { ok: false }; }
      add = (Array.isArray(add) ? add : []).filter((s) => typeof s === "string").map((s) => s.trim().slice(0, 200)).filter(Boolean).slice(0, 3);
      if (add.length === 0) return { ok: false };
      // new steps go in front of the first pending step so the small one comes first
      const firstPending = steps.find((s) => !s.done);
      const base = firstPending ? firstPending.position - add.length : (steps.at(-1)?.position ?? -1) + 1;
      const ins = await supabase.from("steps").insert(add.map((title, i) => ({ goal_id: goalId, title, position: base + i })));
      if (ins.error) return { ok: false };
      await supabase.from("goals").update({ status: "moving" }).eq("id", goalId);
    } else {
      const moves = movesFor(reason, steps);
      for (const m of moves) {
        const u = await supabase.from("steps").update({ due_at: m.due }).eq("id", m.id);
        if (u.error) return { ok: false };
      }
      if (reason === "emergency" && moves.length === 0) await supabase.from("goals").update({ status: "paused" }).eq("id", goalId);
      if (reason === "forgot" && moves.length > 0) await supabase.from("goals").update({ status: "moving" }).eq("id", goalId);
    }
    await supabase.from("hobati_logs").insert({ goal_id: goalId, reason });
    revalidatePath(`/${lang}/app`);
    return { ok: true };
  } catch (e) {
    console.error("hobati apply:", e instanceof Error ? e.message : e);
    return { ok: false };
  }
}
