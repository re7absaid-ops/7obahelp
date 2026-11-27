"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { dict, type Lang } from "@/lib/i18n";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";
import PasswordField from "./PasswordField";

export default function ResetForm({ lang }: { lang: Lang }) {
  const d = dict[lang];
  const R = d.recovery;
  const router = useRouter();
  const [ready, setReady] = useState<"checking" | "yes" | "no">("checking");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!supabaseConfigured) { setReady("no"); return; }
    createClient().auth.getUser().then(({ data }) => setReady(data.user ? "yes" : "no"));
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    const f = new FormData(e.currentTarget);
    const p1 = String(f.get("p1") || ""), p2 = String(f.get("p2") || "");
    if (p1.length < 8) { setErr(R.short); return; }
    if (p1 !== p2) { setErr(R.mismatch); return; }
    setBusy(true);
    try {
      const { error } = await createClient().auth.updateUser({ password: p1 });
      if (error) throw error;
      setDone(true);
      setTimeout(() => { router.push(`/${lang}/app`); router.refresh(); }, 1200);
    } catch {
      setErr(d.form.error);
    } finally {
      setBusy(false);
    }
  }

  if (ready === "no") {
    return (
      <div>
        <h1 className="m-0 mb-2 text-4xl font-extrabold leading-snug">{R.rTitle}</h1>
        <p role="alert" className="mb-6 text-[17px]" style={{ color: "#B3402A" }}>{R.expired}</p>
        <Link className="btn btn-primary w-full" href={`/${lang}/forgot`} style={{ minHeight: 52 }}>{R.again}</Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit}>
      <h1 className="m-0 mb-2 text-4xl font-extrabold leading-snug">{R.rTitle}</h1>
      <p className="mb-7 text-[17px] text-muted">{R.rSub}</p>
      <div className="mb-4">
        <label htmlFor="p1" className="mb-1.5 block text-sm font-bold">{R.newPass}</label>
        <PasswordField id="p1" name="p1" lang={lang} minLength={8} autoComplete="new-password" />
      </div>
      <div className="mb-5">
        <label htmlFor="p2" className="mb-1.5 block text-sm font-bold">{R.confirmPass}</label>
        <PasswordField id="p2" name="p2" lang={lang} minLength={8} autoComplete="new-password" />
      </div>
      <button type="submit" className="btn btn-primary w-full" style={{ minHeight: 52 }} disabled={busy || ready === "checking" || done}>{busy ? d.form.wait : R.rSubmit}</button>
      <p role="status" aria-live="polite" className="mt-4 min-h-[1.5rem] text-[15px]" style={{ color: done ? "var(--primary)" : "#B3402A" }}>{done ? R.done : err}</p>
    </form>
  );
}
