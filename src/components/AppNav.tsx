import Link from "next/link";
import { dict, type Lang } from "@/lib/i18n";

export default function AppNav({ lang, active }: { lang: Lang; active: "goals" | "today" | "companion" | "play" }) {
  const d = dict[lang].companion;
  const item = (href: string, label: string, on: boolean) => (
    <Link href={href} aria-current={on ? "page" : undefined}
      className={`inline-flex min-h-[44px] items-center rounded-full border px-5 text-[15px] font-bold ${on ? "border-primary bg-tint text-primary" : "border-border text-muted"}`}>
      {label}
    </Link>
  );
  return (
    <nav className="mb-8 flex flex-wrap gap-2" aria-label="app">
      {item(`/${lang}/app`, d.navGoals, active === "goals")}
      {item(`/${lang}/app/today`, dict[lang].daily.nav, active === "today")}
      {item(`/${lang}/app/companion`, d.nav, active === "companion")}
      {item(`/${lang}/app/play`, dict[lang].play.nav, active === "play")}
    </nav>
  );
}
