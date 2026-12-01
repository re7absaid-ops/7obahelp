"use client";
import { useEffect, useState } from "react";
import { addStep, deleteGoal, setGoalStatus, updateGoal } from "@/app/[lang]/app/actions";
import { dict, type Lang } from "@/lib/i18n";
import StepRow, { type Step } from "./StepRow";
import HobatiPanel from "./HobatiPanel";
import PathProgress from "./PathProgress";
import DeadlinePicker from "./DeadlinePicker";

export type Goal = { id: string; title: string; note: string | null; status: "moving" | "paused" | "ready_to_restart"; due_date: string | null; steps: (Step & { position: number })[] };

export default function GoalCard({ goal, lang, index = 0 }: { goal: Goal; lang: Lang; index?: number }) {
  const L = dict[lang].goals;
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const steps = [...goal.steps].sort((a, b) => a.position - b.position);
  const doneCount = steps.filter((s) => s.done).length;
  const pct = steps.length ? Math.round((doneCount / steps.length) * 100) : 0;
  const nextPos = steps.reduce((m, s) => Math.max(m, s.position), -1) + 1;
  const nf = new Intl.NumberFormat("en-US");
  const D = dict[lang].deadline;
  const [days, setDays] = useState<number | null>(null);
  useEffect(() => {
    if (!goal.due_date) { setDays(null); return; }
    const [y, m, d] = goal.due_date.split("-").map(Number);
    const now = new Date();
    const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    setDays(Math.round((new Date(y, m - 1, d).getTime() - t0) / 86400000));
  }, [goal.due_date]);
  const dueText = days === null ? null : days < 0 ? D.late : days === 0 ? D.today : days === 1 ? D.leftOne : D.left.replace("{n}", nf.format(days));
  const dueTone = days === null ? "" : days < 0 ? "border-border text-muted" : days <= 3 ? "border-primary bg-tint text-primary" : "border-border text-muted";

  return (
    <article className="goal-card rise rounded-xl3 border border-border p-6" style={{ ["--i" as string]: index + 3 }}>
      {editing ? (
        <form action={async (fd) => { await updateGoal(fd); setEditing(false); }} className="grid gap-3">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="id" value={goal.id} />
          <input name="title" className="field" defaultValue={goal.title} maxLength={200} required autoFocus aria-label={L.titlePh} />
          <input name="note" className="field" defaultValue={goal.note ?? ""} maxLength={1000} placeholder={L.notePh} aria-label={L.notePh} />
          <DeadlinePicker lang={lang} defaultValue={goal.due_date} />
          <div className="flex gap-2">
            <button className="btn btn-primary" type="submit">{L.save}</button>
            <button className="btn btn-ghost" type="button" onClick={() => setEditing(false)}>{L.cancel}</button>
          </div>
        </form>
      ) : (
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="m-0 break-words text-xl font-bold">{goal.title}</h3>
            {goal.note && <p className="m-0 mt-1 break-words text-[15px] text-muted">{goal.note}</p>}
            {goal.due_date && dueText && (
              <p className={`m-0 mt-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-bold ${dueTone}`}>
                <span aria-hidden="true">⏳</span>{dueText}
                <span className="font-normal opacity-80" dir="ltr">· {D.by} {goal.due_date}</span>
              </p>
            )}
          </div>
          <button type="button" className="pill" onClick={() => setEditing(true)}>{L.edit}</button>
        </div>
      )}

      <form action={setGoalStatus} className="mt-4 flex flex-wrap gap-2" aria-label={L.status[goal.status]}>
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="id" value={goal.id} />
        {(["moving", "paused", "ready_to_restart"] as const).map((k) => (
          <button key={k} type="submit" name="status" value={k} aria-pressed={goal.status === k}
            className={`inline-flex min-h-[44px] items-center rounded-full border px-4 text-sm font-bold ${goal.status === k ? "border-primary bg-tint text-primary" : "border-border text-muted"}`}>
            {L.status[k]}
          </button>
        ))}
      </form>

      <HobatiPanel goalId={goal.id} lang={lang} highlight={goal.status !== "moving"} />

      <div className="mt-5">
        <PathProgress done={doneCount} total={steps.length} lang={lang} />
        <div className="mt-1 flex justify-between text-sm font-bold text-muted">
          <span>{L.steps}</span>
          <span>{nf.format(doneCount)} {L.of} {nf.format(steps.length)} {L.done}</span>
        </div>
      </div>

      {steps.length === 0 ? (
        <p className="mt-4 text-[15px] text-muted">{L.noSteps}</p>
      ) : (
        <ul className="m-0 mt-2 list-none p-0">
          {steps.map((s) => <StepRow key={s.id} step={s} lang={lang} L={L} />)}
        </ul>
      )}

      <form action={addStep} className="mt-3 flex flex-wrap gap-2">
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="goal_id" value={goal.id} />
        <input type="hidden" name="position" value={nextPos} />
        <input name="title" className="field min-w-0 flex-1" maxLength={200} placeholder={L.stepPh} aria-label={L.stepPh} required />
        <button className="btn btn-primary" type="submit">{L.addStep}</button>
      </form>

      <div className="mt-5 border-t border-border pt-4">
        {confirm ? (
          <form action={deleteGoal} className="flex flex-wrap gap-2">
            <input type="hidden" name="lang" value={lang} />
            <input type="hidden" name="id" value={goal.id} />
            <button className="btn" type="submit" style={{ background: "#B3402A", color: "#fff" }}>{L.confirmDel}</button>
            <button className="btn btn-ghost" type="button" onClick={() => setConfirm(false)}>{L.cancel}</button>
          </form>
        ) : (
          <button type="button" className="pill" onClick={() => setConfirm(true)}>{L.del}</button>
        )}
      </div>
    </article>
  );
}
