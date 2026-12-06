export const dynamic = "force-dynamic";

import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { dict, isLang } from "@/lib/i18n";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AppNav from "@/components/AppNav";
import GoalCard, { type Goal } from "@/components/GoalCard";
import PushSettings from "@/components/PushSettings";
import ReminderWatcher, { type DueStep } from "@/components/ReminderWatcher";
import { addGoal } from "./actions";
import WeeklyPatterns, { type HobatiLog } from "@/components/WeeklyPatterns";
import DeleteAccount from "@/components/DeleteAccount";
import DeadlinePicker from "@/components/DeadlinePicker";
import UsernameForm from "@/components/UsernameForm";
import SummaryCards, { type Summary } from "@/components/SummaryCards";
import TimezoneSync from "@/components/TimezoneSync";
import GreetingHero from "@/components/GreetingHero";
import TodayFocus, { type FocusItem } from "@/components/TodayFocus";

export default async function AppHome({ params }: { params: { lang: string } }) {
  cookies(); // opt into dynamic rendering: this page depends on the session
  if (!isLang(params.lang)) notFound();
  const lang = params.lang;
  const d = dict[lang];

  let name: string | null = null;
  let goals: Goal[] = [];
  let loadError = false;
  let summary: Summary | null = null;
  let savedTz: string | null = null;
  let hlogs: HobatiLog[] = [];
  let asked: "morning" | "evening" | null = null;
  if (supabaseConfigured) {
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) redirect(`/${lang}/login`);
    name = ((data.user.user_metadata?.full_name as string) || "").trim() || null;
    // Independent queries run in parallel: one round trip instead of three
    const since = new Date(Date.now() - 28 * 86400000).toISOString();
    const [res, prof, hl, ask] = await Promise.all([
      supabase.from("goals").select("id,title,note,status,due_date,steps(id,title,done,position,due_at,remind_before_min)").order("created_at", { ascending: false }),
      supabase.from("profiles").select("timezone").eq("id", data.user.id).maybeSingle(),
      supabase.from("hobati_logs").select("reason,created_at").gte("created_at", since).order("created_at", { ascending: false }).limit(500),
      supabase.from("checkins").select("kind").eq("status", "sent").gte("sent_at", new Date(Date.now() - 24 * 3600000).toISOString()).order("sent_at", { ascending: false }).limit(1),
    ]);
    asked = ((ask.data?.[0]?.kind as "morning" | "evening" | undefined) ?? null);
    if (res.error) loadError = true;
    else goals = (res.data ?? []) as unknown as Goal[];
    // Summary: computed in the database from the user's real steps, in the user's own time zone
    savedTz = (prof.data?.timezone as string | null) ?? null;
    if (!hl.error) hlogs = (hl.data ?? []) as HobatiLog[];
    const sum = await supabase.rpc("home_summary", { p_tz: savedTz ?? "Asia/Riyadh" });
    if (!sum.error && sum.data) summary = sum.data as Summary;
  }

  const due: DueStep[] = goals.flatMap((g) =>
    g.steps.filter((s) => s.due_at && !s.done).map((s) => ({ id: s.id, title: s.title, goal: g.title, due_at: s.due_at!, remind_before_min: s.remind_before_min }))
  );
  // Next steps to focus on: dated steps first (earliest first), then the rest in goal order. Real data only.
  const pendingAll = goals.flatMap((g) => [...g.steps].sort((a, b) => a.position - b.position).filter((s) => !s.done).map((s) => ({ id: s.id, title: s.title, goal: g.title, due_at: s.due_at })));
  const focus: FocusItem[] = [
    ...pendingAll.filter((s) => s.due_at).sort((a, b) => new Date(a.due_at!).getTime() - new Date(b.due_at!).getTime()),
    ...pendingAll.filter((s) => !s.due_at),
  ].slice(0, 6);
  const ringIsDay = !!summary && summary.day.due > 0;
  const ring: number | null = !summary ? null : ringIsDay ? Math.round((summary.day.done / summary.day.due) * 100) : summary.week.percent;
  const msgs = d.welcome;
  const welcome = msgs[Math.floor(Math.random() * msgs.length)];

  return (
    <>
      <Header lang={lang} />
      <main className="mx-auto max-w-[1200px] px-5 py-8">
        <AppNav lang={lang} active="goals" />
        {supabaseConfigured ? (
          <GreetingHero name={name} lang={lang} ring={ring} ringIsDay={ringIsDay} welcome={welcome} />
        ) : (
          <h1 className="mb-6 text-4xl font-extrabold">{d.app.title}</h1>
        )}
        {asked && (
          <Link href={`/${lang}/app/today`} className="soft-card rise mb-5 flex min-h-[56px] items-center gap-3 px-5 py-3 text-[16px] font-medium no-underline">
            <span aria-hidden="true">🌅</span><span className="flex-1">{asked === "evening" ? d.daily.review.evening : d.daily.asked}</span><span className="text-primary" aria-hidden="true">{lang === "ar" ? "←" : "→"}</span>
          </Link>
        )}
        {supabaseConfigured && !name && <UsernameForm lang={lang} />}
        {supabaseConfigured && <TimezoneSync current={savedTz} />}
        {supabaseConfigured && !loadError && <TodayFocus items={focus} hasGoals={goals.length > 0} lang={lang} />}
        {supabaseConfigured && !loadError && (
          <Link href={`/${lang}/app/play`} className="soft-card rise group mb-6 flex items-center gap-4 p-5 no-underline transition-transform duration-300 hover:-translate-y-1" style={{ ["--i" as string]: 3, color: "inherit" }}>
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-2xl" style={{ background: "linear-gradient(135deg, var(--acc), var(--sec))" }} aria-hidden="true">🌼</span>
            <span className="min-w-0 flex-1"><b className="block text-lg font-semibold">{d.play.teaser}</b><span className="text-[15px] text-muted">{d.play.teaserSub}</span></span>
            <span className="pill transition-colors group-hover:bg-tint">{d.play.open}</span>
          </Link>
        )}
        {summary && <SummaryCards summary={summary} lang={lang} />}
        {supabaseConfigured && !loadError && <WeeklyPatterns logs={hlogs} lang={lang} tz={savedTz ?? "Asia/Riyadh"} />}
        {supabaseConfigured && <ReminderWatcher steps={due} lang={lang} />}
        {supabaseConfigured && !loadError && <PushSettings lang={lang} />}
        {!supabaseConfigured && (
          <p role="note" className="mb-8 rounded-2xl bg-peach p-4 text-[15px]" style={{ color: "var(--onpeach)" }}>{d.app.setup}</p>
        )}
        {supabaseConfigured && (
          <>
            <details className="soft-card rise group mb-6" style={{ ["--i" as string]: 3 }} open={goals.length === 0}>
              <summary className="flex min-h-[56px] cursor-pointer list-none items-center gap-3 px-6 text-lg font-extrabold text-primary">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-tint text-xl transition-transform duration-300 group-open:rotate-45" aria-hidden="true">+</span>
                {d.flow.newGoal}
              </summary>
            <form action={addGoal} className="grid gap-3 px-5 pb-5">
              <input type="hidden" name="lang" value={lang} />
              <input name="title" className="field" maxLength={200} placeholder={d.goals.titlePh} aria-label={d.goals.titlePh} required />
              <input name="note" className="field" maxLength={1000} placeholder={d.goals.notePh} aria-label={d.goals.notePh} />
              <DeadlinePicker lang={lang} />
              <div><button className="btn btn-primary" type="submit">{d.goals.add}</button></div>
            </form>
            </details>
            {loadError && <p role="alert" className="mb-6 text-[15px]" style={{ color: "#B3402A" }}>{d.goals.error}</p>}
            {goals.length === 0 && !loadError ? (
              <section className="soft-card p-6">
                <h2 className="mb-2 text-2xl font-bold">{d.goals.empty}</h2>
                <p className="m-0 text-muted">{d.goals.emptySub}</p>
              </section>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {goals.map((g, i) => <GoalCard key={g.id} goal={g} lang={lang} index={i} />)}
              </div>
            )}
          </>
        )}
        {supabaseConfigured && (
          <form action={`/${lang}/auth/signout`} method="post" className="mt-8">
            <button className="btn btn-ghost" type="submit">{d.app.signout}</button>
          </form>
        )}
        {supabaseConfigured && <DeleteAccount lang={lang} />}
        {!supabaseConfigured && <Link className="btn btn-ghost mt-8" href={`/${lang}`}>←</Link>}
      </main>
      <Footer lang={lang} />
    </>
  );
}
