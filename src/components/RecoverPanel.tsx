"use client";
import { useState, useTransition } from "react";
import { applyRecovery, proposeRecovery } from "@/app/[lang]/app/companion-actions";
import { dict, type Lang } from "@/lib/i18n";
import type { Recovery } from "@/lib/gemini";

export default function RecoverPanel({ goalId, lang, highlight }: { goalId: string; lang: Lang; highlight: boolean }) {
  const R = dict[lang].recover;
  const [proposal, setProposal] = useState<Recovery | null>(null);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();

  function ask() {
    setErr(""); setProposal(null);
    const fd = new FormData(); fd.set("lang", lang); fd.set("goal_id", goalId);
    start(async () => {
      try {
        const r = await proposeRecovery(fd);
        if (r.status === "ok") setProposal(r.proposal);
        else setErr(r.status === "no_key" ? R.noKey : r.status === "rate" ? R.rate : r.code ? `${R.error} (${r.code})` : R.error);
      } catch { setErr(R.error); }
    });
  }

  function accept() {
    if (!proposal) return;
    const fd = new FormData(); fd.set("lang", lang); fd.set("goal_id", goalId); fd.set("steps", JSON.stringify(proposal.steps));
    start(async () => {
      try { const r = await applyRecovery(fd); if (r.ok) setProposal(null); else setErr(R.error); } catch { setErr(R.error); }
    });
  }

  return (
    <div className="mt-4">
      {!proposal && (
        <button type="button" onClick={ask} disabled={pending} className={highlight ? "btn btn-primary" : "pill"}>
          {pending ? `${R.loading}…` : R.btn}
        </button>
      )}
      {err && <p role="alert" className="m-0 mt-2 text-[15px]" style={{ color: "#B3402A" }}>{err}</p>}
      {proposal && (
        <section className="rounded-2xl bg-peach p-4" style={{ color: "var(--onpeach)" }} aria-label={R.title}>
          <h4 className="m-0 mb-2 text-sm font-bold">{R.title}</h4>
          <p className="m-0 mb-3 text-[15px]">{proposal.message}</p>
          <ul className="m-0 mb-3 list-disc ps-5 text-[15px]">
            {proposal.steps.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" onClick={accept} disabled={pending}>{R.accept}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setProposal(null)}>{R.dismiss}</button>
          </div>
          <p className="m-0 mt-2 text-xs opacity-75">{R.hint}</p>
        </section>
      )}
    </div>
  );
}
