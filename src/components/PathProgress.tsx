"use client";
import { useEffect, useState } from "react";
import { dict, type Lang } from "@/lib/i18n";

// A winding path that fills as steps are completed. Real data only: done / total.
export default function PathProgress({ done, total, lang }: { done: number; total: number; lang: Lang }) {
  const L = dict[lang].flow;
  const [on, setOn] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOn(true), 120); return () => clearTimeout(t); }, []);

  const n = total === 0 ? 5 : Math.min(Math.max(total, 3), 8);
  const filled = total === 0 ? 0 : Math.round((done / total) * n);
  const complete = total > 0 && done === total;
  const W = 300, H = 84, pad = 22;
  const pts = Array.from({ length: n }, (_, i) => ({
    x: pad + (i * (W - pad * 2)) / (n - 1),
    y: H / 2 + Math.sin(i * 1.5) * 20,
  }));
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < n; i++) {
    const a = pts[i - 1], b = pts[i], mx = (a.x + b.x) / 2;
    d += ` C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`;
  }
  const frac = n > 1 ? Math.max(0, Math.min(1, (filled - 1) / (n - 1))) : 0;
  const offset = on ? 1 - (filled <= 0 ? 0 : frac) : 1;
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <div className="flip-rtl" role="progressbar" aria-label={L.pathAria} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" fill="none" aria-hidden="true">
        <path d={d} stroke="var(--border)" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 9" />
        <path d={d} pathLength={1} stroke="var(--primary)" strokeWidth="4.5" strokeLinecap="round"
          strokeDasharray="1" strokeDashoffset={offset} style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(.2,.7,.2,1)" }} />
        {pts.map((p, i) => {
          const isLast = i === n - 1;
          const isDone = i < filled;
          const isNext = i === filled && !complete;
          if (isLast) {
            return (
              <g key={i} transform={`translate(${p.x} ${p.y})`}>
                {complete && <circle r="14" fill="var(--acc)" opacity=".35" className="floaty" />}
                <path d="M0 -12 L3.2 -4 L12 -3.5 L5 2.2 L7.5 11 L0 6 L-7.5 11 L-5 2.2 L-12 -3.5 L-3.2 -4 Z"
                  fill={complete ? "var(--acc)" : "var(--card)"} stroke={complete ? "var(--acc)" : "var(--sec)"} strokeWidth="2" strokeLinejoin="round" />
              </g>
            );
          }
          return (
            <g key={i} transform={`translate(${p.x} ${p.y})`}>
              {isNext && <circle r="9" fill="var(--acc)" style={{ transformOrigin: "center", animation: "pulse-ring 2s ease-out infinite" }} />}
              <circle r={isDone ? 8 : 7} fill={isDone ? "var(--primary)" : "var(--card)"} stroke={isDone ? "var(--primary)" : isNext ? "var(--acc)" : "var(--sec)"} strokeWidth="2.5"
                style={{ transition: "fill .5s, r .5s" }} />
              {isDone && <path d="M-3.5 0 L-1 2.8 L3.8 -2.6" stroke="var(--onp)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
            </g>
          );
        })}
      </svg>
      {complete && <span className="sr-only">{L.bloom}</span>}
    </div>
  );
}
