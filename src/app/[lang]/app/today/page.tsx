export const dynamic = "force-dynamic";
export const maxDuration = 60;
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { dict, isLang } from "@/lib/i18n";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AppNav from "@/components/AppNav";
import DailyCheckin from "@/components/DailyCheckin";
import ReviewPanel, { type ReviewItem } from "@/components/ReviewPanel";
import { localDayRange, safeTz } from "@/lib/daily";
import DailySettings, { type CheckinSettings } from "@/components/DailySettings";

export default async function TodayPage({ params }: { params: { lang: string } }) {
  cookies();
  if (!isLang(params.lang)) notFound();
  const lang = params.lang;
  const D = dict[lang].daily;
  let settings: CheckinSettings = { morning_time: null, evening_time: null, remind_before_min: 15, enabled: true };
  let review: ReviewItem[] = [];
  let eveningAsked = false;
  if (supabaseConfigured) {
    const supabase = createClient();
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) redirect(`/${lang}/login`);
    const { data } = await supabase.from("checkin_settings").select("morning_time,evening_time,remind_before_min,enabled").maybeSingle();
    if (data) settings = data as CheckinSettings;
    const { data: prof } = await supabase.from("profiles").select("timezone").eq("id", u.user.id).maybeSingle();
    const tz = safeTz(prof?.timezone as string | null);
    const { start, end } = localDayRange(tz);
    type Row = { id: string; title: string; done: boolean; due_at: string | null };
    const sel = "id,title,done,due_at,goals!inner(category)";
    const [timed, untimed, ev] = await Promise.all([
      supabase.from("steps").select(sel).eq("goals.category", "daily").gte("due_at", start).lt("due_at", end).order("due_at"),
      supabase.from("steps").select(sel).eq("goals.category", "daily").is("due_at", null).gte("created_at", start).lt("created_at", end).order("position"),
      supabase.from("checkins").select("id", { count: "exact", head: true }).eq("kind", "evening").eq("status", "sent"),
    ]);
    const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    review = [...((timed.data ?? []) as unknown as Row[]), ...((untimed.data ?? []) as unknown as Row[])]
      .map((r) => ({ id: r.id, title: r.title, done: r.done, due_label: r.due_at ? fmt.format(new Date(r.due_at)) : null }));
    eveningAsked = (ev.count ?? 0) > 0;
  }
  return (
    <>
      <Header lang={lang} />
      <main className="mx-auto max-w-[760px] px-5 py-8">
        <AppNav lang={lang} active="today" />
        <h1 className="mb-2 text-4xl font-extrabold">{D.title}</h1>
        <p className="mb-6 text-[17px] text-muted">{D.intro}</p>
        {eveningAsked && <p className="soft-card mb-5 p-4 text-[16px] font-medium">🌙 {D.review.evening}</p>}
        <DailyCheckin lang={lang} />
        <ReviewPanel lang={lang} items={review} open={eveningAsked} />
        <DailySettings lang={lang} initial={settings} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
