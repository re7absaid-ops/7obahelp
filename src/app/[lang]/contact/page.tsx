import { notFound } from "next/navigation";
import { dict, isLang } from "@/lib/i18n";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { SUPPORT_EMAIL } from "@/lib/site";
import ContactForm from "@/components/ContactForm";

export default function Contact({ params }: { params: { lang: string } }) {
  if (!isLang(params.lang)) notFound();
  const lang = params.lang;
  const L = dict[lang].support;
  const wa = (process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "").replace(/[^\d]/g, "");
  const mail = SUPPORT_EMAIL;
  return (
    <>
      <Header lang={lang} />
      <main className="mx-auto max-w-[560px] px-6 py-14">
        <h1 className="mb-2 text-4xl font-extrabold">{L.title}</h1>
        <p className="mb-8 text-[17px] text-muted">{L.sub}</p>
        {wa && (
          <a className="btn btn-ghost mb-8 w-full" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">{L.whatsapp}</a>
        )}
        <ContactForm lang={lang} />
        {mail && <p className="mt-6 text-[15px] text-muted">{L.mail} <span dir="ltr" className="font-bold text-text">{mail}</span></p>}
      </main>
      <Footer lang={lang} />
    </>
  );
}
