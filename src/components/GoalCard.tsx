"use client";
import { useState } from "react";
import { addStep, deleteGoal, setGoalStatus, updateGoal } from "@/app/[lang]/app/actions";
import { dict, type Lang } from "@/lib/i18n";
import StepRow, { type Step } from "./StepRow";
import RecoverPanel from "./RecoverPanel";

export type Goal = { id: string; title: string; note: string | null; status: "moving" | "paused" | "ready_to_restart"; steps: (Step & { position: number })[] };

export default function GoalCard({ goal, lang }: { goal: Goal; lang: Lang }) {
  const L = dict[lang].goals;
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const steps = [...goal.steps].sort((a, b) => a.position - b.position);
  const doneCount = steps.filter((s) => s.done).length;
  const pct = steps.length ? Math.round((doneCount / steps.length) * 100) : 0;
  const nextPos = steps.reduce((m, s) => Math.max(m, s.position), -1) + 1;
  const nf = new Intl.NumberFormat(lang === "ar" ? "ar-SA" : "en");

  return (
    <article className="rounded-xl3 border border-border bg-card p-6">
      {editing ? (
        <form action={async (fd) => { await updateGoal(fd); setEditing(false); }} className="grid gap-3">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="id" value={goal.id} />
          <input name="title" className="field" defaultValue={goal.title} maxLength={200} required autoFocus aria-label={L.titlePh} />
          <input name="note" className="field" defaultValue={goal.note ?? ""} maxLength={1000} placeholder={L.notePh} aria-label={L.notePh} />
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

      <RecoverPanel goalId={goal.id} lang={lang} highlight={goal.status !== "moving"} />

      <div className="mt-5">
        <div className="mb-2 flex justify-between text-sm text-muted">
          <span>{L.steps}</span>
          <span>{nf.format(doneCount)} {L.of} {nf.format(steps.length)} {L.done}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-border" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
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
