"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";

type Props = { lang: string; signin: string; cta: string; back: string };

// Signed out: sign-in + get-started. Signed in: no sign-in button, and a "back to my tasks" button on every page except the tasks page.
export default function HeaderAuth({ lang, signin, cta, back }: Props) {
  const path = usePathname();
  const [state, setState] = useState<"loading" | "in" | "out">("loading");

  useEffect(() => {
    if (!supabaseConfigured) { setState("out"); return; }
    const sb = createClient();
    sb.auth.getSession().then(({ data }) => setState(data.session ? "in" : "out")).catch(() => setState("out"));
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => setState(session ? "in" : "out"));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (state === "loading") return null;
  if (state === "out") {
    return (
      <>
        <Link className="pill" href={`/${lang}/login`}>{signin}</Link>
        <Link className="btn btn-primary" href={`/${lang}/signup`}>{cta}</Link>
      </>
    );
  }
  const onTasks = (path || "").replace(/\/+$/, "") === `/${lang}/app`;
  if (onTasks) return null;
  return <Link className="btn btn-primary" href={`/${lang}/app`}>{back}</Link>;
}
