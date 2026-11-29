import { dict, type Lang } from "@/lib/i18n";

export type Summary = {
  tz: string;
  day: { due: number; done: number; remaining: number; overdue: number };
  week: { total: number; done: number; open: number; percent: number | null };
  undated: number;
};

function Stat({ value, label, tone }: { value: string; label: string; tone?: "alert" }) {
  const alert = tone === "alert";
  return (
    <div className={`min-w-0 rounded-2xl p-4 ${alert ? "bg-peach" : "bg-tint"}`} style={alert ? { color: "var(--onpeach)" } : undefined}>
      <div className="text-3xl font-extrabold leading-tight">{value}</div>
      <div className={`mt-1 text-sm font-bold ${alert ? "" : "text-muted"}`}>{label}</div>
    </div>
  );
}

export default function SummaryCards({ summary, lang }: { summary: Summary; lang: Lang }) {
  const S = dict[lang].summary;
  const nf = new Intl.NumberFormat(lang === "ar" ? "ar-SA" : "en-US");
  const n = (v: number) => nf.format(v);
  const pct = summary.week.percent;
  const pf = new Intl.NumberFormat(lang === "ar" ? "ar-SA" : "en-US", { style: "percent" });
  const nothing = summary.day.due === 0 && summary.week.total === 0;

  return (
    <section aria-label={S.aria} className="mb-8">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="min-w-0 rounded-xl3 border border-border bg-card p-6">
          <h2 className="mb-4 mt-0 text-xl font-bold">{S.todayTitle}</h2>
          <div className="grid grid-cols-2 gap-3">
            <Stat value={n(summary.day.due)} label={S.due} />
            <Stat value={n(summary.day.done)} label={S.done} />
            <Stat value={n(summary.day.remaining)} label={S.remaining} />
            <Stat value={n(summary.day.overdue)} label={S.overdue} tone={summary.day.overdue > 0 ? "alert" : undefined} />
          </div>
        </div>

        <div className="min-w-0 rounded-xl3 border border-border bg-card p-6">
          <h2 className="mb-4 mt-0 text-xl font-bold">{S.weekTitle}</h2>
          <div className="grid grid-cols-2 gap-3">
            <Stat value={n(summary.week.total)} label={S.wTotal} />
            <Stat value={n(summary.week.done)} label={S.wDone} />
            <Stat value={pct === null ? "—" : pf.format(pct / 100)} label={S.wPct} />
            <Stat value={n(summary.week.open)} label={S.wOpen} tone={summary.week.open > 0 ? "alert" : undefined} />
          </div>
          <div
            className="mt-4 h-2.5 overflow-hidden rounded-full bg-border"
            role="progressbar" aria-label={S.wPct} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct ?? 0}
          >
            <div className="h-full rounded-full bg-primary" style={{ width: `${pct ?? 0}%` }} />
          </div>
        </div>
      </div>
      {(nothing || summary.undated > 0) && (
        <p className="mb-0 mt-3 text-sm text-muted">
          {nothing && <span>{S.empty}</span>}
          {nothing && summary.undated > 0 && <span> · </span>}
          {summary.undated > 0 && <span>{S.undated.replace("{n}", n(summary.undated))}</span>}
        </p>
      )}
    </section>
  );
}
