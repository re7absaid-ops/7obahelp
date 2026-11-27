"use client";
import { useState } from "react";
import Link from "next/link";
import { dict, type Lang } from "@/lib/i18n";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";

export default function ForgotForm({ lang }: { lang: Lang }) {
  const d = dict[lang];
  const R = d.recovery;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg(null);
    if (!supabaseConfigured) { setMsg({ ok: false, text: d.form.notConfigured }); return; }
    const email = String(new FormData(e.currentTarget).get("email") || "").trim();
    setBusy(true);
    try {
      const { error } = await createClient().auth.resetPasswordForEmail(email, {
        redirectTo: `${location.origin}/${lang}/auth/callback?next=/${lang}/reset`,
      });
      // Same message either way, so the form never reveals which emails are registered
      if (error && error.status && error.status >= 500) throw error;
      setMsg({ ok: true, text: R.fSent });
    } catch {
      setMsg({ ok: false, text: d.form.error });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <h1 className="m-0 mb-2 text-4xl font-extrabold leading-snug">{R.fTitle}</h1>
      <p className="mb-7 text-[17px] text-muted">{R.fSub}</p>
      <div className="mb-5">
        <label htmlFor="email" className="mb-1.5 block text-sm font-bold">{d.form.email}</label>
        <input id="email" name="email" className="field" type="email" dir="ltr" autoComplete="email" required />
      </div>
      <button type="submit" className="btn btn-primary w-full" style={{ minHeight: 52 }} disabled={busy}>{busy ? d.form.wait : R.fSubmit}</button>
      <p role="status" aria-live="polite" className="mt-4 min-h-[1.5rem] text-[15px]" style={{ color: msg?.ok ? "var(--primary)" : "#B3402A" }}>{msg?.text}</p>
      <p className="mt-4 text-center text-[15px]">
        <Link className="font-bold text-primary underline underline-offset-4" href={`/${lang}/login`}>{R.back}</Link>
      </p>
    </form>
  );
}
