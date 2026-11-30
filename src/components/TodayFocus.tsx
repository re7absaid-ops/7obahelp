"use client";
import { useState, useTransition } from "react";
import { toggleStep } from "@/app/[lang]/app/actions";
import { dict, type Lang } from "@/lib/i18n";

export type FocusItem = { id: string; title: string; goal: string; due_at: string | null };

const PETALS = [
  { dx: "-70px", dy: "-60px" }, { dx: "70px", dy: "-64px" }, { dx: "-96px", dy: "6px" }, { dx: "98px", dy: "10px" },
  { dx: "-52px", dy: "64px" }, { dx: "56px", dy: "66px" }, { dx: "0px", dy: "-90px" }, { dx: "0px", dy: "84px" },
];

export default function TodayFocus({ items, hasGoals, lang }: { items: FocusItem[]; hasGoals: boolean; lang: Lang }) {
  const F = dict[lang].flow;
  const [idx, setIdx] = useState(0);
  const [cheer, setCheer] = useState<string | null>(null);
  const [burst, setBurst] = useState(0);
  const [pending, start] = useTransition();
  const item = items.length ? items[idx % items.length] : null;

  function complete() {
    if (!item) return;
    setCheer(F.cheers[Math.floor(Math.random() * F.cheers.length)]);
    setBurst((b) => b + 1);
    const fd = new FormData();
    fd.set("lang", lang); fd.set("id", item.id); fd.set("done", "true");
    start(async () => {
      try { await toggleStep(fd); } catch { setCheer(null); }
      setIdx(0);
      setTimeout(() => setCheer(null), 2600);
    });
  }

  let body: React.ReactNode;
  if (cheer) {
    body = (
      <div role="status" className="rise py-4 text-center">
        <p className="m-0 text-3xl font-extrabold md:text-4xl">{cheer}</p>
      </div>
    );
  } else if (item) {
    body = (
      <>
        <span className="inline-flex items-center gap-2 rounded-full bg-card/80 px-3.5 py-1.5 text-sm font-bold text-primary">
          <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full rounded-full bg-acc" style={{ animation: "pulse-ring 2s ease-out infinite" }} /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-acc" /></span>
          {F.kicker}
        </span>
        <h2 className="my-4 break-words text-2xl font-extrabold leading-snug md:text-4xl">{item.title}</h2>
        <p className="m-0 mb-6 text-[15px] text-muted">{F.fromGoal}: <b>{item.goal}</b></p>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={complete} disabled={pending} className="btn cta-glow px-9 text-lg text-onp" style={{ minHeight: 56 }}>
            {F.doneBtn}
          </button>
          {items.length > 1 && (
            <button type="button" className="pill" onClick={() => setIdx((i) => (i + 1) % items.length)}>{F.another}</button>
          )}
        </div>
      </>
    );
  } else {
    body = <p className="m-0 text-xl font-bold leading-relaxed md:text-2xl">{!hasGoals ? F.noGoals : F.noSteps}</p>;
  }

  return (
    <section className="mesh rise mb-8 p-7 md:p-10" style={{ ["--i" as string]: 2 }} aria-label={F.kicker}>
      <div className="blob floaty" style={{ width: 160, height: 160, top: -50, insetInlineEnd: -40, background: "color-mix(in srgb, var(--acc) 40%, transparent)" }} aria-hidden="true" />
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-8">
        <div className="min-w-0 flex-1 basis-[280px]">{body}</div>
        <div className="mx-auto text-center" aria-hidden="true">
          <div className="orb"><span className="orb-ring"><span className="orb-dot" /></span><span className="orb-core" /></div>
          <p className="mb-0 mt-2 text-sm text-muted">{F.breathe}</p>
        </div>
      </div>
      {burst > 0 && (
        <div key={burst} className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
          <span className="absolute h-24 w-24 rounded-full border-2 border-acc" style={{ animation: "ripple 1.1s ease-out forwards" }} />
          {PETALS.map((p, i) => (
            <span key={i} className="absolute h-3 w-3 rounded-full" style={{ background: i % 2 ? "var(--acc)" : "var(--sec)", ["--dx" as string]: p.dx, ["--dy" as string]: p.dy, animation: "petal 1.2s ease-out forwards" }} />
          ))}
        </div>
      )}
    </section>
  );
}
