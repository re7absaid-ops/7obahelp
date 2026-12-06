"use client";
import { useState, useTransition } from "react";
import { applyReview, type Decision } from "@/app/[lang]/app/daily-actions";
import { dict, type Lang } from "@/lib/i18n";

export type ReviewItem = { id: string; title: string; done: boolean; due_label: string | null };
type Act = Decision["action"];

export default function ReviewPanel({ lang, items, open }: { lang: Lang; items: ReviewItem[]; open: boolean }) {
  const R = dict[lang].daily.review;
  const nf = new Intl.NumberFormat("en-US");
  const pending = items.filter((i) => !i.done);
  const doneN = items.length - pending.length;
  const [acts, setActs] = useState<Record<string, Act>>({});
  const [times, setTimes] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [busy, start] = useTransition();

  const apply = () => start(async () => {
    setMsg("");
    const decisions: Decision[] = pending.map((i) => ({ id: i.id, action: acts[i.id] ?? "keep", time: times[i.id] }));
    if (decisions.some((d) => d.action === "time" && !d.time)) { setMsg(R.error); return; }
    const r = await applyReview(lang, decisions);
    setMsg(r.status === "ok" ? R.ok.replace("{m}", nf.format(r.moved)).replace("{d}", nf.format(r.done)).replace("{x}", nf.format(r.dropped)) : R.error);
  });

  const opts: [Act, string][] = [["keep", R.keep], ["done", R.done], ["tomorrow", R.tomorrow], ["time", R.time], ["drop", R.drop]];
  return (
    <details className="soft-card mt-6 px-5 py-1" open={open}>
      <summary className="flex min-h-[48px] cursor-pointer list-none items-center text-[17px] font-bold">{R.title}</summary>
      <div className="grid gap-3 pb-5">
        <p className="m-0 text-[15px] text-muted">{R.intro}</p>
        {items.length === 0 ? <p className="m-0 text-[15px]">{R.none}</p> : (
          <>
            <p className="m-0 rounded-2xl bg-tint p-3 text-[15px] font-medium">{R.summary.replace("{d}", nf.format(doneN)).replace("{t}", nf.format(items.length))}</p>
            {pending.length === 0 && <p className="m-0 text-[15px] text-primary">{R.allDone}</p>}
            <ul className="m-0 grid list-none gap-3 p-0">
              {pending.map((i) => (
                <li key={i.id} className="grid gap-2 rounded-2xl p-3" style={{ background: "color-mix(in srgb, var(--card) 70%, transparent)" }}>
                  <p className="m-0 text-[16px] font-medium">{i.title}{i.due_label && <span className="ms-2 text-sm font-normal text-muted" dir="ltr">⏰ {i.due_label}</span>}</p>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={i.title}>
                    {opts.map(([k, label]) => {
                      const on = (acts[i.id] ?? "keep") === k;
                      return (
                        <button key={k} type="button" role="radio" aria-checked={on} onClick={() => setActs((a) => ({ ...a, [i.id]: k }))}
                          className={`inline-flex min-h-[44px] items-center rounded-full border px-4 text-sm font-bold ${on ? "border-primary bg-tint text-primary" : "border-border text-muted"}`}>{label}</button>
                      );
                    })}
                    {acts[i.id] === "time" && (
                      <input type="time" className="field w-auto" dir="ltr" value={times[i.id] ?? ""} onChange={(e) => setTimes((t) => ({ ...t, [i.id]: e.target.value }))} aria-label={R.time} />
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {pending.length > 0 && <div><button className="btn btn-primary" type="button" onClick={apply} disabled={busy}>{busy ? R.applying : R.apply}</button></div>}
          </>
        )}
        {msg && <p className="m-0 text-[15px] text-primary" role="status">{msg}</p>}
      </div>
    </details>
  );
}
