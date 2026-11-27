import Image from "next/image";
import Link from "next/link";
import { dict, type Lang } from "@/lib/i18n";
import { SUPPORT_EMAIL } from "@/lib/site";

export default function AuthShell({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const d = dict[lang];
  return (
    <div className="flex min-h-screen flex-wrap">
      <main className="flex min-w-0 flex-[1_1_480px] flex-col justify-center px-6 py-12 md:px-[5vw]">
        <div className="mx-auto w-full max-w-[440px]">
          <Link href={`/${lang}`} aria-label="7oba">
            <Image src="/7oba-logo.png" alt="7oba" width={84} height={84} priority className="mb-8 h-[84px] w-auto rounded-[14px]" />
          </Link>
          {children}
          <p className="mt-10 text-center text-sm text-muted">
            <Link className="font-bold text-primary underline underline-offset-4" href={`/${lang}/contact`}>{d.support.btn}</Link>
            {" · "}<a dir="ltr" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
          </p>
        </div>
      </main>
      <aside className="relative min-h-[360px] min-w-0 flex-[1.15_1_520px] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/hero.jpg" alt="" className={`absolute inset-0 h-full w-full object-cover ${lang === "en" ? "-scale-x-100" : ""}`} />
        <div className="absolute inset-0" style={{ background: "var(--veil)" }} aria-hidden="true" />
        <p className="absolute bottom-11 m-0 max-w-[15em] text-3xl font-extrabold leading-normal" style={{ insetInline: 40 }}>
          {d.quote}
          <small className="mt-2.5 block text-base font-medium text-muted">{d.quoteSub}</small>
        </p>
      </aside>
    </div>
  );
}
