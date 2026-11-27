"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { dict, type Lang } from "@/lib/i18n";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";
import PasswordField from "./PasswordField";

export default function AuthForm({ lang, mode }: { lang: Lang; mode: "login" | "signup" }) {
  const d = dict[lang];
  const m = mode === "login" ? d.login : d.signup;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg(null);
    if (!supabaseConfigured) { setMsg({ kind: "err", text: d.form.notConfigured }); return; }
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") || "");
    const password = String(f.get("password") || "");
    setBusy(true);
    try {
      const supabase = createClient();
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push(`/${lang}/app`);
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { data: { full_name: String(f.get("name") || "") }, emailRedirectTo: `${location.origin}/${lang}/auth/callback?next=/${lang}/app` },
        });
        if (error) throw error;
        if (data.session) { router.push(`/${lang}/app`); router.refresh(); }
        else setMsg({ kind: "ok", text: d.form.checkEmail });
      }
    } catch {
      setMsg({ kind: "err", text: d.form.error });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate={false}>
      <h1 className="m-0 mb-2 text-4xl font-extrabold leading-snug">{m.title}</h1>
      <p className="mb-7 text-[17px] text-muted">{m.sub}</p>
      {mode === "signup" && (
        <div className="mb-4">
          <label htmlFor="name" className="mb-1.5 block text-sm font-bold">{d.form.name}</label>
          <input id="name" name="name" className="field" type="text" placeholder={d.form.namePh} autoComplete="name" required />
        </div>
      )}
      <div className="mb-4">
        <label htmlFor="email" className="mb-1.5 block text-sm font-bold">{d.form.email}</label>
        <input id="email" name="email" className="field" type="email" dir="ltr" autoComplete="email" required />
      </div>
      <div className="mb-5">
        <label htmlFor="password" className="mb-1.5 block text-sm font-bold">{d.form.pass}</label>
        <PasswordField id="password" name="password" lang={lang} minLength={8}
          autoComplete={mode === "login" ? "current-password" : "new-password"} />
        {mode === "signup" && <p className="mt-1.5 text-sm text-muted">{d.form.passHint}</p>}
        {mode === "login" && (
          <p className="mt-2 text-sm"><Link className="inline-flex min-h-[44px] items-center font-bold text-primary underline underline-offset-4" href={`/${lang}/forgot`}>{d.recovery.forgot}</Link></p>
        )}
      </div>
      <button type="submit" className="btn btn-primary w-full" style={{ minHeight: 52 }} disabled={busy}>
        {busy ? d.form.wait : m.submit}
      </button>
      <p role="status" aria-live="polite" className="mt-4 min-h-[1.5rem] text-[15px]"
        style={{ color: msg?.kind === "err" ? "#B3402A" : "var(--primary)" }}>{msg?.text}</p>
      <p className="mt-4 text-center text-[15px] text-muted">
        {m.swapQ}{" "}
        <Link className="font-bold text-primary underline underline-offset-4" href={`/${lang}/${mode === "login" ? "signup" : "login"}`}>{m.swapA}</Link>
      </p>
    </form>
  );
}
