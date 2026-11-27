import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { dict, isLang } from "@/lib/i18n";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AppNav from "@/components/AppNav";
import CompanionChat, { type Msg } from "@/components/CompanionChat";

export default async function CompanionPage({ params }: { params: { lang: string } }) {
  cookies();
  if (!isLang(params.lang)) notFound();
  const lang = params.lang;
  const d = dict[lang];

  let msgs: Msg[] = [];
  if (supabaseConfigured) {
    const supabase = createClient();
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) redirect(`/${lang}/login`);
    const { data } = await supabase.from("companion_messages").select("id,role,content").order("created_at", { ascending: false }).limit(50);
    msgs = ((data ?? []) as Msg[]).reverse();
  }

  return (
    <>
      <Header lang={lang} />
      <main className="mx-auto max-w-[760px] px-6 py-14">
        <AppNav lang={lang} active="companion" />
        <h1 className="mb-2 text-4xl font-extrabold">{d.companion.title}</h1>
        <p className="mb-8 text-[17px] text-muted">{d.companion.intro}</p>
        <CompanionChat lang={lang} initial={msgs} />
      </main>
      <Footer lang={lang} />
    </>
  );
}
