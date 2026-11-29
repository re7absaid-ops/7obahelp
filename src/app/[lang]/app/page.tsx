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
import ReminderWatcher, { type DueStep } from "@/components/ReminderWatcher";
import { addGoal } from "./actions";
import UsernameForm from "@/components/UsernameForm";
import SummaryCards, { type Summary } from "@/components/SummaryCards";
import TimezoneSync from "@/components/TimezoneSync";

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
  if (supabaseConfigured) {
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) redirect(`/${lang}/login`);
    name = ((data.user.user_metadata?.full_name as string) || "").trim() || null;
    const res = await supabase
      .from("goals")
      .select("id,title,note,status,steps(id,title,done,position,due_at,remind_before_min)")
      .order("created_at", { ascending: false });
    if (res.error) loadError = true;
    else goals = (res.data ?? []) as unknown as Goal[];
    // Summary: computed in the database from the user's real steps, in the user's own time zone
    const prof = await supabase.from("profiles").select("timezone").eq("id", data.user.id).maybeSingle();
    savedTz = (prof.data?.timezone as string | null) ?? null;
    const sum = await supabase.rpc("home_summary", { p_tz: savedTz ?? "Asia/Riyadh" });
    if (!sum.error && sum.data) summary = sum.data as Summary;
  }

  const due: DueStep[] = goals.flatMap((g) =>
    g.steps.filter((s) => s.due_at && !s.done).map((s) => ({ id: s.id, title: s.title, goal: g.title, due_at: s.due_at!, remind_before_min: s.remind_before_min }))
  );
  const msgs = d.welcome;
  const welcome = msgs[Math.floor(Math.random() * msgs.length)];

  return (
    <>
      <Header lang={lang} />
      <main className="mx-auto max-w-[1200px] px-6 py-14">
        <AppNav lang={lang} active="goals" />
        <h1 className="mb-2 text-4xl font-extrabold">{d.app.title}</h1>
        {name ? (
          <p className="mb-4 text-lg text-muted">{d.app.welcome}{lang === "ar" ? "،" : ","} {name}</p>
        ) : (
          supabaseConfigured && <UsernameForm lang={lang} />
        )}
        {supabaseConfigured && (
          <p role="status" className="mb-8 rounded-2xl bg-peach p-5 text-lg font-bold" style={{ color: "var(--onpeach)" }}>{welcome}</p>
        )}
        {supabaseConfigured && <TimezoneSync current={savedTz} />}
        {summary && <SummaryCards summary={summary} lang={lang} />}
        {supabaseConfigured && <ReminderWatcher steps={due} lang={lang} />}
        {!supabaseConfigured && (
          <p role="note" className="mb-8 rounded-2xl bg-peach p-4 text-[15px]" style={{ color: "var(--onpeach)" }}>{d.app.setup}</p>
        )}
        {supabaseConfigured && (
          <>
            <form action={addGoal} className="mb-8 grid gap-3 rounded-xl3 border border-border bg-card p-6">
              <input type="hidden" name="lang" value={lang} />
              <h2 className="m-0 text-xl font-bold">{d.goals.add}</h2>
              <input name="title" className="field" maxLength={200} placeholder={d.goals.titlePh} aria-label={d.goals.titlePh} required />
              <input name="note" className="field" maxLength={1000} placeholder={d.goals.notePh} aria-label={d.goals.notePh} />
              <div><button className="btn btn-primary" type="submit">{d.goals.add}</button></div>
            </form>
            {loadError && <p role="alert" className="mb-6 text-[15px]" style={{ color: "#B3402A" }}>{d.goals.error}</p>}
            {goals.length === 0 && !loadError ? (
              <section className="rounded-xl3 border border-border bg-card p-8">
                <h2 className="mb-2 text-2xl font-bold">{d.goals.empty}</h2>
                <p className="m-0 text-muted">{d.goals.emptySub}</p>
              </section>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {goals.map((g) => <GoalCard key={g.id} goal={g} lang={lang} />)}
              </div>
            )}
          </>
        )}
        {supabaseConfigured && (
          <form action={`/${lang}/auth/signout`} method="post" className="mt-8">
            <button className="btn btn-ghost" type="submit">{d.app.signout}</button>
          </form>
        )}
        {!supabaseConfigured && <Link className="btn btn-ghost mt-8" href={`/${lang}`}>←</Link>}
      </main>
      <Footer lang={lang} />
    </>
  );
}
