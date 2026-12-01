export const dynamic = "force-dynamic";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { dict, isLang } from "@/lib/i18n";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AppNav from "@/components/AppNav";
import Garden from "@/components/Garden";
import CalmBubbles from "@/components/CalmBubbles";

export default async function PlayPage({ params }: { params: { lang: string } }) {
  cookies();
  if (!isLang(params.lang)) notFound();
  const lang = params.lang;
  const P = dict[lang].play;
  let done = 0, goals = 0;
  if (supabaseConfigured) {
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) redirect(`/${lang}/login`);
    const [s, g] = await Promise.all([
      supabase.from("steps").select("id", { count: "exact", head: true }).eq("done", true),
      supabase.from("goals").select("id", { count: "exact", head: true }),
    ]);
    done = s.count ?? 0; goals = g.count ?? 0;
  }
  return (
    <>
      <Header lang={lang} />
      <main className="mx-auto max-w-[900px] px-6 py-14">
        <AppNav lang={lang} active="play" />
        <header className="rise mb-8"><h1 className="m-0 text-4xl font-light md:text-5xl">{P.title}</h1><p className="mb-0 mt-2 text-lg text-muted">{P.sub}</p></header>
        <div className="grid gap-6">
          <Garden done={done} goals={goals} lang={lang} />
          <CalmBubbles lang={lang} />
        </div>
      </main>
      <Footer lang={lang} />
    </>
  );
}
