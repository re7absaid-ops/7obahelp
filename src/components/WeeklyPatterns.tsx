import { dict, type Lang } from "@/lib/i18n";

export type HobatiLog = { reason: string; created_at: string };
const REASONS = ["low_energy", "too_big", "emergency", "forgot"] as const;
const DAY = 86400000;

function parts(iso: string, tz: string) {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short", hour: "numeric", hourCycle: "h23" }).formatToParts(new Date(iso));
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(f.find((p) => p.type === "weekday")?.value ?? "");
  const hour = Number(f.find((p) => p.type === "hour")?.value ?? 0);
  return { wd, hour };
}

export default function WeeklyPatterns({ logs, lang, tz }: { logs: HobatiLog[]; lang: Lang; tz: string }) {
  if (logs.length === 0) return null;
  const W = dict[lang].weekly;
  const nf = new Intl.NumberFormat("en-US");
  const now = Date.now();
  const thisWeek = logs.filter((l) => now - new Date(l.created_at).getTime() < 7 * DAY).length;
  const lastWeek = logs.filter((l) => { const a = now - new Date(l.created_at).getTime(); return a >= 7 * DAY && a < 14 * DAY; }).length;

  const counts = REASONS.map((r) => ({ r, n: logs.filter((l) => l.reason === r).length }));
  const top = [...counts].sort((a, b) => b.n - a.n)[0];
  const max = Math.max(1, top.n);

  const bucket = (h: number) => (h >= 5 && h < 12 ? "morning" : h >= 12 && h < 17 ? "afternoon" : h >= 17 && h < 22 ? "evening" : "night") as "morning" | "afternoon" | "evening" | "night";
  const wdCount = new Array(7).fill(0);
  const bCount: Record<string, number> = { morning: 0, afternoon: 0, evening: 0, night: 0 };
  for (const l of logs) { const p = parts(l.created_at, tz); if (p.wd >= 0) wdCount[p.wd]++; bCount[bucket(p.hour)]++; }
  const enough = logs.length >= 3;
  const topWd = wdCount.indexOf(Math.max(...wdCount));
  const topB = Object.entries(bCount).sort((a, b) => b[1] - a[1])[0][0] as "morning" | "afternoon" | "evening" | "night";

  const trend = thisWeek < lastWeek ? W.trendDown : thisWeek > lastWeek ? W.trendUp : W.trendSame;

  return (
    <section aria-label={W.title} className="soft-card rise mb-6 p-5" style={{ ["--i" as string]: 4 }}>
      <div className="mb-1 flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-full text-lg" style={{ background: "linear-gradient(135deg, var(--acc), var(--sec))" }} aria-hidden="true">🌿</span>
        <h2 className="m-0 text-xl font-bold">{W.title}</h2>
      </div>
      <p className="m-0 mb-4 text-[15px] text-muted">{W.sub}</p>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <p className="m-0 mb-2 text-sm font-bold text-muted">{W.reasonsTitle}</p>
          <ul className="m-0 grid list-none gap-2 p-0">
            {counts.map(({ r, n }) => (
              <li key={r} className="grid gap-1">
                <div className="flex justify-between gap-3 text-[15px]"><span>{dict[lang].hobati.reasons[r]}</span><b>{nf.format(n)}</b></div>
                <div className="h-2 overflow-hidden rounded-full bg-tint" aria-hidden="true"><div className="h-full rounded-full" style={{ width: `${(n / max) * 100}%`, background: "var(--primary)" }} /></div>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid content-start gap-3 text-[15px]">
          <p className="m-0 rounded-2xl bg-tint p-3"><b>{nf.format(thisWeek)}</b> {W.thisWeek} · <b>{nf.format(lastWeek)}</b> {W.lastWeek}. {trend}</p>
          {top.n > 0 && <p className="m-0 rounded-2xl bg-tint p-3">{W.tips[top.r]}</p>}
          {enough && <p className="m-0 rounded-2xl bg-tint p-3">{W.pattern.replace("{day}", W.days[topWd]).replace("{time}", W.times[topB])}</p>}
        </div>
      </div>
      <p className="m-0 mt-3 text-xs text-muted">{W.note}</p>
    </section>
  );
}
