"use client";
import { useState, useTransition } from "react";
import { hobatiApply, hobatiPropose, type HobatiProposal, type Reason } from "@/app/[lang]/app/hobati-actions";
import { dict, type Lang } from "@/lib/i18n";

const REASONS: Reason[] = ["low_energy", "too_big", "emergency", "forgot"];

export default function HobatiPanel({ goalId, lang, highlight }: { goalId: string; lang: Lang; highlight: boolean }) {
  const H = dict[lang].hobati;
  const [open, setOpen] = useState(false);
  const [proposal, setProposal] = useState<HobatiProposal | null>(null);
  const [err, setErr] = useState("");
  const [doneMsg, setDoneMsg] = useState("");
  const [pending, start] = useTransition();

  function form(reason: Reason, extra?: Record<string, string>) {
    const fd = new FormData(); fd.set("lang", lang); fd.set("goal_id", goalId); fd.set("reason", reason);
    Object.entries(extra ?? {}).forEach(([k, v]) => fd.set(k, v));
    return fd;
  }

  function choose(reason: Reason) {
    setErr(""); setProposal(null); setDoneMsg("");
    start(async () => {
      try {
        const r = await hobatiPropose(form(reason));
        if (r.status === "ok") setProposal(r.proposal); else setErr(H.error);
      } catch { setErr(H.error); }
    });
  }

  function accept() {
    if (!proposal) return;
    start(async () => {
      try {
        const r = await hobatiApply(form(proposal.reason, { steps: JSON.stringify(proposal.addSteps) }));
        if (r.ok) { setProposal(null); setOpen(false); setDoneMsg(H.done); } else setErr(H.error);
      } catch { setErr(H.error); }
    });
  }

  const canApply = proposal && (proposal.addSteps.length > 0 || proposal.moveCount > 0 || proposal.pause);

  return (
    <div className="mt-4">
      {!open && (
        <button type="button" onClick={() => { setOpen(true); setDoneMsg(""); }} className={highlight ? "btn btn-primary" : "pill"}>{H.btn}</button>
      )}
      {doneMsg && <p role="status" className="m-0 mt-2 text-[15px] font-bold text-primary">{doneMsg}</p>}
      {open && (
        <section className="rounded-2xl bg-peach p-4" style={{ color: "var(--onpeach)" }} aria-label={H.title}>
          <h4 className="m-0 mb-1 text-base font-bold">{H.title}</h4>
          <p className="m-0 mb-3 text-[15px]">{H.ask}</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label={H.ask}>
            {REASONS.map((k) => (
              <button key={k} type="button" disabled={pending} onClick={() => choose(k)} aria-pressed={proposal?.reason === k}
                className={`inline-flex min-h-[44px] items-center rounded-full border px-4 text-sm font-bold ${proposal?.reason === k ? "border-primary bg-card text-primary" : "border-current"}`}>
                {H.reasons[k]}
              </button>
            ))}
          </div>
          {pending && <p className="m-0 mt-3 text-[15px]">{H.loading}…</p>}
          {err && <p role="alert" className="m-0 mt-3 text-[15px]" style={{ color: "#B3402A" }}>{err}</p>}
          {proposal && !pending && (
            <div className="mt-4 rounded-xl bg-card p-4 text-text">
              <p className="m-0 mb-2 text-[15px] font-bold">{proposal.message}</p>
              {proposal.addSteps.length > 0 && (
                <ul className="m-0 mb-3 list-disc ps-5 text-[15px]">{proposal.addSteps.map((s, i) => <li key={i}>{s}</li>)}</ul>
              )}
              {proposal.ai && <p className="m-0 mb-3 text-xs text-muted">{H.aiNote}</p>}
              <div className="flex flex-wrap gap-2">
                {canApply && <button type="button" className="btn btn-primary" onClick={accept} disabled={pending}>{H.accept}</button>}
                <button type="button" className="btn btn-ghost" onClick={() => setProposal(null)}>{H.dismiss}</button>
              </div>
              <p className="m-0 mt-2 text-xs text-muted">{H.hint}</p>
            </div>
          )}
          {!proposal && <button type="button" className="pill mt-3" onClick={() => { setOpen(false); setErr(""); }}>{H.close}</button>}
        </section>
      )}
    </div>
  );
}
