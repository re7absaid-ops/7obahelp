import { dict, type Lang } from "@/lib/i18n";
import PathProgress from "./PathProgress";
import Reveal from "./Reveal";

// Illustrative screens built from the real design. The content is sample text, labeled as such.
function Frame({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <figure className="m-0 flex h-full flex-col">
      <div className="pebble flex-1 rounded-[34px] p-3">
        <div className="h-full rounded-[26px] p-4" style={{ background: "color-mix(in srgb, var(--bg) 70%, var(--card))" }}>{children}</div>
      </div>
      <figcaption className="mt-3 text-center text-[15px] font-medium text-muted">{label}</figcaption>
    </figure>
  );
}

export default function Showcase({ lang }: { lang: Lang }) {
  const d = dict[lang];
  const S = d.showcase;
  const nf = new Intl.NumberFormat("en-US");
  return (
    <section aria-label={S.title} className="mx-auto max-w-[1200px] px-5 pb-16 md:pb-24">
      <Reveal>
        <h2 className="mb-3 text-3xl font-medium leading-snug md:text-[40px]">{S.title}</h2>
        <p className="mb-2 max-w-[36em] text-lg text-muted">{S.sub}</p>
        <p className="mb-8 text-sm text-muted">{S.sample}</p>
      </Reveal>
      <div className="grid gap-5 md:grid-cols-3">
        <Reveal className="h-full">
          <Frame label={S.f1}>
            <h3 className="m-0 text-xl font-medium">{S.goal}</h3>
            <p className="m-0 mt-2 inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-sm font-medium text-muted"><span aria-hidden="true">⏳</span>{S.due}</p>
            <div className="mt-3"><PathProgress done={2} total={5} lang={lang} /></div>
            <p className="m-0 mt-1 text-sm font-medium text-muted">{nf.format(2)} {d.goals.of} {nf.format(5)} {d.goals.done}</p>
            <ul className="m-0 mt-3 grid list-none gap-2 p-0 text-[15px]">
              {S.steps.map((s, i) => (
                <li key={s} className="flex items-center gap-3 rounded-2xl bg-card/70 px-3 py-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-xs" style={i < 2 ? { background: "var(--primary)", color: "var(--onp)", borderColor: "var(--primary)" } : undefined} aria-hidden="true">{i < 2 ? "✓" : ""}</span>
                  <span className={i < 2 ? "text-muted line-through" : ""}>{s}</span>
                </li>
              ))}
            </ul>
          </Frame>
        </Reveal>
        <Reveal delay={120} className="h-full">
          <Frame label={S.f2}>
            <h3 className="m-0 text-xl font-medium">{d.hobati.title}</h3>
            <p className="m-0 mb-3 mt-1 text-[15px] text-muted">{d.hobati.ask}</p>
            <ul className="m-0 grid list-none gap-2 p-0 text-[15px]">
              {(["low_energy", "too_big", "emergency", "forgot"] as const).map((r, i) => (
                <li key={r} className="rounded-2xl px-4 py-3" style={i === 0 ? { background: "var(--tint)", color: "var(--primary)", fontWeight: 500 } : { background: "color-mix(in srgb, var(--card) 70%, transparent)" }}>{d.hobati.reasons[r]}</li>
              ))}
            </ul>
            <p className="m-0 mt-3 rounded-2xl p-3 text-[15px]" style={{ background: "var(--peach)", color: "var(--onpeach)" }}>{S.reply}</p>
            <p className="m-0 mt-2 text-xs text-muted">{d.hobati.hint}</p>
          </Frame>
        </Reveal>
        <Reveal delay={240} className="h-full">
          <Frame label={S.f3}>
            <div className="rounded-3xl bg-card/90 p-4 shadow-sm">
              <p className="m-0 flex items-center gap-2 text-xs font-medium text-muted"><span className="inline-block h-4 w-4 rounded-md" style={{ background: "var(--primary)" }} aria-hidden="true" />7oba · {S.now}</p>
              <p className="m-0 mt-2 text-[16px] font-medium">{S.notifHead}</p>
              <p className="m-0 mt-1 text-[15px] text-muted">{S.notifBody}</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-center text-sm font-medium">
                <span className="rounded-full bg-tint px-3 py-2 text-primary">{S.snooze1}</span>
                <span className="rounded-full bg-tint px-3 py-2 text-primary">{S.snooze2}</span>
              </div>
            </div>
            <p className="m-0 mt-4 rounded-2xl p-3 text-[15px] text-muted" style={{ background: "color-mix(in srgb, var(--card) 70%, transparent)" }}>{S.mail}</p>
          </Frame>
        </Reveal>
      </div>
    </section>
  );
}
