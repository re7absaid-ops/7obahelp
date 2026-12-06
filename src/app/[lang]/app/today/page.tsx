export const dynamic = "force-dynamic";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { dict, isLang } from "@/lib/i18n";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AppNav from "@/components/AppNav";
import DailyCheckin from "@/components/DailyCheckin";
import DailySettings, { type CheckinSettings } from "@/components/DailySettings";

export default async function TodayPage({ params }: { params: { lang: string } }) {
  cookies();
  if (!isLang(params.lang)) notFound();
  const lang = params.lang;
  const D = dict[lang].daily;
  let settings: CheckinSettings = { morning_time: null, evening_time: null, remind_before_min: 15, enabled: true };
  if (supabaseConfigured) {
    const supabase = createClient();
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) redirect(`/${lang}/login`);
    const { data } = await supabase.from("checkin_settings").select("morning_time,evening_time,remind_before_min,enabled").maybeSingle();
    if (data) settings = data as CheckinSettings;
  }
  return (
    <>
      <Header lang={lang} />
      <main className="mx-auto max-w-[760px] px-5 py-8">
        <AppNav lang={lang} active="today" />
        <h1 className="mb-2 text-4xl font-extrabold">{D.title}</h1>
        <p className="mb-6 text-[17px] text-muted">{D.intro}</p>
        <DailyCheckin lang={lang} />
        <DailySettings lang={lang} initial={settings} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
