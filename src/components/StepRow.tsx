"use client";
import { useEffect, useState } from "react";
import { deleteStep, setStepDue, toggleStep, updateStep } from "@/app/[lang]/app/actions";
import { dict, type Lang } from "@/lib/i18n";
import { downloadIcs, googleCalendarUrl, toLocalInput } from "@/lib/calendar";

export type Step = { id: string; title: string; done: boolean; due_at: string | null; remind_before_min: number };
type Labels = { edit: string; del: string; save: string; cancel: string; done_aria: string };

export default function StepRow({ step, lang, L }: { step: Step; lang: Lang; L: Labels }) {
  const R = dict[lang].remind;
  const [editing, setEditing] = useState(false);
  const [remOpen, setRemOpen] = useState(false);
  const [dueLabel, setDueLabel] = useState("");
  // Optimistic: the check responds instantly while the server catches up
  const [done, setDone] = useState(step.done);
  useEffect(() => setDone(step.done), [step.done]);

  useEffect(() => {
    setDueLabel(step.due_at ? new Date(step.due_at).toLocaleString(lang === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en", { dateStyle: "medium", timeStyle: "short" }) : "");
  }, [step.due_at, lang]);

  if (editing) {
    return (
      <li className="py-2">
        <form action={async (fd) => { await updateStep(fd); setEditing(false); }} className="flex flex-wrap gap-2">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="id" value={step.id} />
          <input name="title" defaultValue={step.title} className="field min-w-0 flex-1" maxLength={200} required autoFocus
            onKeyDown={(e) => { if (e.key === "Escape") setEditing(false); }} aria-label={L.edit} />
          <button className="btn btn-primary" type="submit">{L.save}</button>
          <button className="btn btn-ghost" type="button" onClick={() => setEditing(false)}>{L.cancel}</button>
        </form>
      </li>
    );
  }

  const iconBtn = "flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-tint";
  return (
    <li className="border-b border-border py-1 last:border-0">
      <div className="flex items-center gap-2">
        <form action={async (fd) => { setDone((v) => !v); try { await toggleStep(fd); } catch { setDone(step.done); } }}>
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="id" value={step.id} />
          <input type="hidden" name="done" value={String(!step.done)} />
          <button type="submit" role="checkbox" aria-checked={done} aria-label={L.done_aria} className="flex h-11 w-11 items-center justify-center">
            <span className={`flex h-[26px] w-[26px] items-center justify-center rounded-full border-2 transition-all duration-300 ${done ? "scale-105 border-primary bg-primary text-onp" : "border-sec hover:scale-110 hover:border-primary"}`}>
              {done && <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path className="check-draw" d="M5 12l5 5 9-10" /></svg>}
            </span>
          </button>
        </form>
        <span className="min-w-0 flex-1">
          <span className={`block break-words text-[15px] transition-colors duration-300 ${done ? "text-muted line-through" : ""}`}>{step.title}</span>
          {step.due_at && <span className="block text-[13px] text-primary" suppressHydrationWarning>⏰ {dueLabel}</span>}
        </span>
        <button type="button" className={iconBtn} onClick={() => setRemOpen((v) => !v)} aria-expanded={remOpen} aria-label={R.open}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>
        </button>
        <button type="button" className={iconBtn} onClick={() => setEditing(true)} aria-label={L.edit}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
        </button>
        <form action={deleteStep}>
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="id" value={step.id} />
          <button type="submit" className={iconBtn} aria-label={L.del}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14H6L5 6" /></svg>
          </button>
        </form>
      </div>

      {remOpen && (
        <div className="mb-2 rounded-2xl bg-tint p-4">
          <form
            className="grid gap-3"
            action={async (fd) => {
              const v = String(fd.get("local") ?? "");
              fd.set("due_at", v ? new Date(v).toISOString() : "");
              fd.delete("local");
              await setStepDue(fd);
              setRemOpen(false);
            }}
          >
            <input type="hidden" name="lang" value={lang} />
            <input type="hidden" name="id" value={step.id} />
            <div>
              <label htmlFor={`d-${step.id}`} className="mb-1 block text-sm font-bold">{R.when}</label>
              <input id={`d-${step.id}`} name="local" type="datetime-local" className="field" dir="ltr"
                defaultValue={step.due_at ? toLocalInput(step.due_at) : ""} />
            </div>
            <div>
              <label htmlFor={`r-${step.id}`} className="mb-1 block text-sm font-bold">{R.before}</label>
              <select id={`r-${step.id}`} name="remind_before_min" className="field" defaultValue={String(step.remind_before_min)}>
                <option value="0">{R.at0}</option>
                <option value="10">{R.m10}</option>
                <option value="60">{R.h1}</option>
                <option value="1440">{R.d1}</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-primary" type="submit">{R.save}</button>
              {step.due_at && (
                <button className="btn btn-ghost" type="submit"
                  onClick={(e) => { const f = e.currentTarget.form; if (f) (f.elements.namedItem("local") as HTMLInputElement).value = ""; }}>{R.clear}</button>
              )}
            </div>
          </form>
          {step.due_at && (
            <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
              <a className="pill" href={googleCalendarUrl(step.title, step.due_at, "7oba")} target="_blank" rel="noopener noreferrer">{R.gcal}</a>
              <button className="pill" type="button" onClick={() => downloadIcs(step.id, step.title, step.due_at!, step.remind_before_min)}>{R.ics}</button>
            </div>
          )}
        </div>
      )}
    </li>
  );
}
