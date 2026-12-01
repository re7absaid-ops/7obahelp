"use client";
import { useState } from "react";
import { dict, type Lang } from "@/lib/i18n";

function iso(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function plus(days: number, months = 0) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  if (months) d.setMonth(d.getMonth() + months);
  else d.setDate(d.getDate() + days);
  return iso(d);
}

export default function DeadlinePicker({ lang, defaultValue = "" }: { lang: Lang; defaultValue?: string | null }) {
  const L = dict[lang].deadline;
  const [val, setVal] = useState(defaultValue ?? "");
  const chips: { label: string; value: () => string }[] = [
    { label: L.week, value: () => plus(7) },
    { label: L.month, value: () => plus(0, 1) },
    { label: L.quarter, value: () => plus(0, 3) },
  ];
  return (
    <fieldset className="m-0 grid gap-2 border-0 p-0">
      <legend className="mb-1 p-0 text-sm font-bold text-muted">{L.label}</legend>
      <div className="flex flex-wrap items-center gap-2">
        {chips.map((c) => {
          const v = c.value();
          return (
            <button key={c.label} type="button" onClick={() => setVal(v)} aria-pressed={val === v}
              className={`inline-flex min-h-[44px] items-center rounded-full border px-4 text-sm font-bold ${val === v ? "border-primary bg-tint text-primary" : "border-border text-muted"}`}>
              {c.label}
            </button>
          );
        })}
        <input type="date" name="due_date" value={val} min={iso(new Date())} onChange={(e) => setVal(e.target.value)}
          className="field w-auto" dir="ltr" aria-label={L.label} />
        {val && <button type="button" className="pill" onClick={() => setVal("")}>{L.none}</button>}
      </div>
    </fieldset>
  );
}
