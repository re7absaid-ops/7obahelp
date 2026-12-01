import { dict, type Lang } from "@/lib/i18n";

// Every completed step grows one flower. Real data only: `done` comes from the user's steps.
const COLORS = ["#E6A58B", "#D98268", "#EBC26B", "#C98BA0", "#8FA99A"];
function rng(seed: number) { let t = seed + 0x6d2b79f5; return () => { t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export default function Garden({ done, goals, lang }: { done: number; goals: number; lang: Lang }) {
  const P = dict[lang].play;
  const n = Math.min(done, 40);
  const r = rng(7);
  const flowers = Array.from({ length: n }, (_, i) => {
    const x = 18 + r() * 364;
    const base = 170 + r() * 34;
    const h = 38 + r() * 46;
    return { i, x, base, h, s: 0.75 + r() * 0.55, c: COLORS[i % COLORS.length], d: (r() * 3).toFixed(2) };
  }).sort((a, b) => a.base - b.base);

  return (
    <section className="soft-card rise overflow-hidden p-0" style={{ ["--i" as string]: 1 }} aria-label={P.gardenTitle}>
      <div className="relative">
        <svg viewBox="0 0 400 220" className="block h-auto w-full" role="img" aria-label={`${P.gardenTitle}: ${done}`}>
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--tint)" /><stop offset="1" stopColor="var(--card)" /></linearGradient>
            <linearGradient id="hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9DB8A8" /><stop offset="1" stopColor="#6F9684" /></linearGradient>
          </defs>
          <rect width="400" height="220" fill="url(#sky)" />
          <circle cx="332" cy="52" r="26" fill="var(--acc)" opacity=".55" className="floaty" />
          <circle cx="332" cy="52" r="15" fill="var(--acc)" />
          <path d="M0 168 C70 138 140 150 200 160 C270 172 330 140 400 156 L400 220 L0 220 Z" fill="url(#hill)" opacity=".75" />
          <path d="M0 190 C90 170 170 186 250 182 C320 178 360 172 400 180 L400 220 L0 220 Z" fill="url(#hill)" />
          {n === 0 && (
            <g transform="translate(200 186)" className="sway">
              <path d="M0 0 C0 -14 -2 -22 -2 -30" stroke="#5F8B78" strokeWidth="3" strokeLinecap="round" fill="none" />
              <ellipse cx="-9" cy="-26" rx="9" ry="5" transform="rotate(-25 -9 -26)" fill="#7FA791" />
              <ellipse cx="7" cy="-33" rx="9" ry="5" transform="rotate(25 7 -33)" fill="#7FA791" />
            </g>
          )}
          {flowers.map((f) => (
            <g key={f.i} transform={`translate(${f.x.toFixed(1)} ${f.base.toFixed(1)}) scale(${f.s.toFixed(2)})`}>
              <g className="sway" style={{ animationDelay: `${f.d}s` }}>
                <path d={`M0 0 C2 ${-f.h * 0.4} -2 ${-f.h * 0.7} 0 ${-f.h}`} stroke="#5F8B78" strokeWidth="2.6" strokeLinecap="round" fill="none" />
                <ellipse cx="-7" cy={-f.h * 0.35} rx="7" ry="3.4" transform={`rotate(-30 -7 ${-f.h * 0.35})`} fill="#7FA791" />
                <g transform={`translate(0 ${-f.h})`}>
                  {[0, 72, 144, 216, 288].map((a) => (<ellipse key={a} cx="0" cy="-7" rx="4.6" ry="7" transform={`rotate(${a})`} fill={f.c} />))}
                  <circle r="4" fill="#FFF3D6" />
                </g>
              </g>
            </g>
          ))}
        </svg>
      </div>
      <div className="grid gap-1 p-6 md:p-8">
        <h2 className="m-0 text-2xl font-semibold md:text-3xl">{P.gardenTitle}</h2>
        <p className="m-0 text-[15px] text-muted">{done === 0 ? P.gardenEmpty : P.gardenLead}</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <span className="rounded-full bg-tint px-4 py-2 text-sm font-medium text-primary">{done} {P.flowers}</span>
          <span className="rounded-full bg-tint px-4 py-2 text-sm font-medium text-primary">{goals} {P.goalsWord}</span>
        </div>
      </div>
    </section>
  );
}
