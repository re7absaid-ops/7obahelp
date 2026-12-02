import Link from "next/link";
import { dict, type Lang } from "@/lib/i18n";
import { SUPPORT_EMAIL } from "@/lib/site";

export default function Footer({ lang }: { lang: Lang }) {
  const d = dict[lang];
  return (
    <footer className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-6 py-10 text-sm text-muted">
      <span className="flex flex-wrap items-center gap-x-5 gap-y-1"><span>{d.footer}</span><Link className="inline-flex min-h-[44px] items-center underline underline-offset-4" href={`/${lang}#name`}>{d.story.link}</Link><Link className="inline-flex min-h-[44px] items-center" href={`/${lang}/privacy`}>{d.legal.privacy}</Link><Link className="inline-flex min-h-[44px] items-center" href={`/${lang}/terms`}>{d.legal.terms}</Link></span>
      <span className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <Link className="inline-flex min-h-[44px] items-center font-bold text-primary underline underline-offset-4" href={`/${lang}/contact`}>{d.support.btn}</Link>
        <a className="inline-flex min-h-[44px] items-center" dir="ltr" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
      </span>
    </footer>
  );
}
