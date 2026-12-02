import Header from "./Header";
import Footer from "./Footer";
import { legal } from "@/lib/legal";
import { dict, type Lang } from "@/lib/i18n";

export default function LegalPage({ lang, kind }: { lang: Lang; kind: "privacy" | "terms" }) {
  const doc = legal[lang][kind];
  return (
    <>
      <Header lang={lang} />
      <main className="mx-auto max-w-[760px] px-5 py-10">
        <h1 className="mb-2 text-4xl font-extrabold">{doc.title}</h1>
        <p className="mb-6 text-sm text-muted">{dict[lang].legal.updated}: <span dir="ltr">{doc.updated}</span></p>
        <p className="mb-8 text-[17px] text-muted">{doc.intro}</p>
        {doc.sections.map((s) => (
          <section key={s.h} className="mb-6">
            <h2 className="mb-2 text-xl font-bold">{s.h}</h2>
            {s.p.map((t, i) => <p key={i} className="m-0 mb-2 text-[16px] leading-relaxed">{t}</p>)}
          </section>
        ))}
      </main>
      <Footer lang={lang} />
    </>
  );
}
