import Link from "next/link";
import { notFound } from "next/navigation";
import { dict, isLang } from "@/lib/i18n";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import Showcase from "@/components/Showcase";

export default function Landing({ params }: { params: { lang: string } }) {
  if (!isLang(params.lang)) notFound();
  const lang = params.lang;
  const d = dict[lang];
  return (
    <>
      <Header lang={lang} />

      {/* Hero: living orb on the aurora */}
      <section className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 pb-16 pt-10 md:grid-cols-[1.1fr_0.9fr] md:pb-24 md:pt-16">
        <div className="rise">
          <span className="inline-flex items-center gap-2 rounded-full bg-tint px-3.5 py-1.5 text-sm font-medium text-primary">
            <span className="h-2 w-2 rounded-full bg-acc" />{d.hero.eyebrow}
          </span>
          <h1 className="my-5 text-4xl font-light leading-[1.35] md:text-[60px]">{d.hero.title}</h1>
          <p className="mb-8 max-w-[30em] text-xl text-muted">{d.hero.lede}</p>
          <div className="flex flex-wrap gap-3">
            <Link className="btn btn-primary cta-glow" href={`/${lang}/signup`}>{d.nav.cta}</Link>
            <a className="btn btn-ghost" href="#how">{d.hero.cta2}</a>
          </div>
        </div>
        <div className="rise relative mx-auto flex items-center justify-center" style={{ ["--i" as string]: 2 }} aria-hidden="true">
          <div className="orb orb-xl">
            <div className="orb-core" />
            <div className="orb-ring"><span className="orb-dot" /></div>
          </div>
          <span className="orb-chip" style={{ top: "8%", insetInlineStart: "0", animationDelay: "-2s" }}>🌱 {d.engine[0].h}</span>
          <span className="orb-chip" style={{ top: "46%", insetInlineEnd: "-2%", animationDelay: "-5s" }}>🌿 {d.engine[2].h}</span>
          <span className="orb-chip" style={{ bottom: "6%", insetInlineStart: "6%", animationDelay: "-7s" }}>🌼 {d.engine[4].h}</span>
        </div>
      </section>

      {/* The problem, said gently */}
      <section className="mx-auto max-w-[1200px] px-5">
        <Reveal>
          <div className="pebble px-6 py-10 md:px-12 md:py-14">
            <p className="m-0 max-w-[26em] text-2xl font-light leading-relaxed md:text-4xl">{d.problem}</p>
          </div>
        </Reveal>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-[1200px] px-5 py-16 md:py-24">
        <Reveal>
          <h2 className="mb-3 text-3xl font-medium leading-snug md:text-[40px]">{d.howTitle}</h2>
          <p className="mb-10 max-w-[36em] text-lg text-muted">{d.howSub}</p>
        </Reveal>
        <ol className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 lg:grid-cols-5">
          {d.engine.map((e, i) => (
            <li key={e.h}>
              <Reveal delay={i * 90} className="h-full">
                <div className="pebble h-full p-5">
                  <span className={`inline-flex h-10 w-10 items-center justify-center rounded-full font-medium ${i === 4 ? "text-[#26332F]" : "text-onp"}`} style={{ background: i === 4 ? "var(--acc)" : "var(--primary)" }}>{i + 1}</span>
                  <h3 className="mb-2 mt-4 text-xl">{e.h}</h3>
                  <p className="m-0 text-[15px] text-muted">{e.p}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <Showcase lang={lang} />

      {/* The name */}
      <section id="name" className="mx-auto max-w-[1200px] px-5 pb-16 md:pb-24">
        <Reveal>
          <div className="mesh grid items-center gap-10 p-6 md:grid-cols-[1fr_1.3fr] md:p-12">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-card px-3.5 py-1.5 text-sm font-medium text-primary">
                <span className="h-2 w-2 rounded-full bg-acc" />{d.story.eyebrow}
              </span>
              <h2 className="my-4 text-3xl font-medium leading-snug md:text-[40px]">{d.story.title}</h2>
              <p className="m-0 text-6xl font-light leading-tight text-primary md:text-[88px]">{d.story.word}</p>
            </div>
            <div>
              <p className="mb-6 text-xl font-medium leading-relaxed md:text-2xl">{d.story.lead}</p>
              <ul className="m-0 mb-6 grid list-none gap-3 p-0 sm:grid-cols-2">
                <li className="pebble p-5"><b className="block text-lg font-medium">{d.story.ex1}</b><span className="text-muted">{d.story.ex1d}</span></li>
                <li className="pebble p-5"><b className="block text-lg font-medium">{d.story.ex2}</b><span className="text-muted">{d.story.ex2d}</span></li>
              </ul>
              <p className="mb-4 rounded-3xl px-5 py-4 text-xl font-medium text-[#26332F]" style={{ background: "var(--acc)" }}>{d.story.eq}</p>
              <p className="m-0 text-lg text-muted">{d.story.close}</p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Final call */}
      <section className="mx-auto max-w-[1200px] px-5 pb-16">
        <Reveal>
          <div className="cta-glow rounded-[40px] px-6 py-14 text-center text-onp md:py-20">
            <h2 className="mx-auto mb-6 max-w-[16em] text-3xl font-medium md:text-[40px]">{d.final}</h2>
            <Link className="btn bg-card text-text" href={`/${lang}/signup`}>{d.nav.cta}</Link>
          </div>
        </Reveal>
      </section>
      <Footer lang={lang} />
    </>
  );
}
