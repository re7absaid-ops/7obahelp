import Link from "next/link";
import { notFound } from "next/navigation";
import { dict, isLang } from "@/lib/i18n";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function Landing({ params }: { params: { lang: string } }) {
  if (!isLang(params.lang)) notFound();
  const lang = params.lang;
  const d = dict[lang];
  return (
    <>
      <Header lang={lang} />
      <div className="relative overflow-hidden border-b border-border">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/hero.jpg" alt="" className={`absolute inset-0 h-full w-full object-cover ${lang === "en" ? "-scale-x-100" : ""}`} />
        <div className="absolute inset-0" style={{ background: "var(--veil)" }} aria-hidden="true" />
        <section className="relative mx-auto flex min-h-[620px] max-w-[1200px] items-center px-6 py-24">
          <div className="max-w-[600px]">
            <span className="inline-flex items-center gap-2 rounded-full bg-tint px-3.5 py-1.5 text-sm font-bold text-primary">
              <span className="h-2 w-2 rounded-full bg-acc" />{d.hero.eyebrow}
            </span>
            <h1 className="my-5 text-4xl font-extrabold leading-[1.35] md:text-[64px]">{d.hero.title}</h1>
            <p className="mb-8 max-w-[30em] text-xl text-muted">{d.hero.lede}</p>
            <div className="flex flex-wrap gap-3.5">
              <Link className="btn btn-primary" href={`/${lang}/signup`}>{d.nav.cta}</Link>
              <a className="btn btn-ghost" href="#how">{d.hero.cta2}</a>
            </div>
          </div>
        </section>
      </div>

      <section className="bg-tint py-14">
        <p className="mx-auto m-0 max-w-[1200px] px-6 text-2xl font-bold leading-relaxed md:text-3xl"><span className="block max-w-[24em]">{d.problem}</span></p>
      </section>

      <section id="how" className="mx-auto max-w-[1200px] px-6 py-20">
        <h2 className="mb-3 text-3xl font-extrabold leading-snug md:text-[40px]">{d.howTitle}</h2>
        <p className="mb-10 max-w-[36em] text-lg text-muted">{d.howSub}</p>
        <ol className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 lg:grid-cols-5">
          {d.engine.map((e, i) => (
            <li key={e.h} className="rounded-xl2 border border-border bg-card p-[22px]">
              <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl font-extrabold ${i === 4 ? "bg-acc text-[#26332F]" : "bg-primary text-onp"}`}>{i + 1}</span>
              <h3 className="mb-2 mt-3.5 text-xl font-bold">{e.h}</h3>
              <p className="m-0 text-[15px] text-muted">{e.p}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-primary py-20 text-center text-onp">
        <h2 className="mx-auto mb-5 max-w-[16em] px-6 text-3xl font-extrabold md:text-[40px]">{d.final}</h2>
        <Link className="btn bg-card text-text" href={`/${lang}/signup`}>{d.nav.cta}</Link>
      </section>
      <Footer lang={lang} />
    </>
  );
}
