"use client";
import { useEffect, useState } from "react";
import { dict, type Lang } from "@/lib/i18n";

export default function GreetingHero({ name, lang, ring, ringIsDay, welcome }: {
  name: string | null; lang: Lang; ring: number | null; ringIsDay: boolean; welcome: string | null;
}) {
  const d = dict[lang];
  const F = d.flow;
  const [greet, setGreet] = useState<string>(d.app.welcome);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const h = new Date().getHours();
    setGreet(h >= 5 && h < 12 ? F.greet.morning : h < 17 ? F.greet.noon : h < 22 ? F.greet.evening : F.greet.night);
    const t = setTimeout(() => setOn(true), 150);
    return () => clearTimeout(t);
  }, [F]);

  const R = 44, C = 2 * Math.PI * R;
  const val = ring ?? 0;
  const nf = new Intl.NumberFormat(lang === "ar" ? "ar-SA" : "en-US");

  return (
    <header className="rise mb-8 flex flex-wrap items-center justify-between gap-6">
      <div className="min-w-0 flex-1">
        <h1 className="m-0 break-words text-4xl font-light leading-tight md:text-6xl">
          {greet}{name ? `${lang === "ar" ? "،" : ","} ` : ""}{name && <span className="font-medium text-primary">{name}</span>}
        </h1>
        <p className="mb-0 mt-2 text-lg text-muted">{F.heroSub}</p>
        {welcome && (
          <p role="status" className="mb-0 mt-5 inline-block max-w-[34em] rounded-2xl bg-peach px-5 py-3 text-[17px] font-bold" style={{ color: "var(--onpeach)" }}>{welcome}</p>
        )}
      </div>
      {ring !== null && (
        <div className="relative h-[120px] w-[120px] shrink-0" role="img" aria-label={`${ringIsDay ? F.ringDay : F.ringWeek}: ${nf.format(val)}%`}>
          <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
            <circle cx="50" cy="50" r={R} fill="none" stroke="var(--border)" strokeWidth="8" />
            <circle cx="50" cy="50" r={R} fill="none" stroke="var(--primary)" strokeWidth="8" strokeLinecap="round"
              strokeDasharray={C} strokeDashoffset={on ? C * (1 - val / 100) : C} style={{ transition: "stroke-dashoffset 1.4s cubic-bezier(.2,.7,.2,1)" }} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-extrabold leading-none">{nf.format(val)}%</span>
            <span className="mt-1 max-w-[74px] text-center text-[10px] font-bold leading-tight text-muted">{ringIsDay ? F.ringDay : F.ringWeek}</span>
          </div>
        </div>
      )}
    </header>
  );
}
