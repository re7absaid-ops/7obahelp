import Link from "next/link";
import Image from "next/image";
import { dict, type Lang } from "@/lib/i18n";
import ThemeToggle from "./ThemeToggle";
import HeaderAuth from "./HeaderAuth";
import InstallButton from "./InstallButton";

export default function Header({ lang }: { lang: Lang }) {
  const d = dict[lang];
  const other: Lang = lang === "ar" ? "en" : "ar";
  return (
    <header className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-7 gap-y-4 border-b border-border px-6 py-3">
      <Link href={`/${lang}`} aria-label="7oba">
        <Image src="/7oba-logo.png" alt="7oba" width={84} height={84} priority className="h-[72px] w-auto rounded-[14px]" />
      </Link>
      <nav className="flex min-w-0 flex-1 flex-wrap gap-x-6 gap-y-2 text-[15px] font-semibold text-muted">
        <a href={`/${lang}#how`}>{d.nav.how}</a>
      </nav>
      <div className="flex flex-wrap items-center gap-3">
        <Link className="pill" href={`/${other}`} hrefLang={other}>{d.nav.langLabel}</Link>
        <InstallButton lang={lang} />
        <ThemeToggle label={d.nav.theme} />
        <HeaderAuth lang={lang} signin={d.nav.signin} cta={d.nav.cta} back={d.nav.back} />
      </div>
    </header>
  );
}
