"use client";
import { useState } from "react";
import { sendSupport, type SendResult } from "@/app/[lang]/contact/actions";
import { dict, type Lang } from "@/lib/i18n";

export default function ContactForm({ lang }: { lang: Lang }) {
  const L = dict[lang].support;
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<SendResult | null>(null);

  async function action(fd: FormData) {
    setBusy(true); setRes(null);
    try {
      const r = await sendSupport(fd);
      setRes(r);
      if (r === "ok") (document.getElementById("support-form") as HTMLFormElement | null)?.reset();
    } catch { setRes("error"); }
    finally { setBusy(false); }
  }

  const text = res === "ok" ? L.ok : res === "not_configured" ? L.notConfigured : res === "error" ? L.err : "";
  return (
    <form id="support-form" action={action} className="grid gap-4">
      <input type="hidden" name="lang" value={lang} />
      <div>
        <label htmlFor="s-email" className="mb-1.5 block text-sm font-bold">{L.email}</label>
        <input id="s-email" name="email" type="email" dir="ltr" className="field" maxLength={320} placeholder={L.emailPh} autoComplete="email" />
      </div>
      <div>
        <label htmlFor="s-msg" className="mb-1.5 block text-sm font-bold">{L.msg}</label>
        <textarea id="s-msg" name="message" required maxLength={2000} rows={6} className="field py-3" style={{ minHeight: 140 }} />
      </div>
      <button type="submit" className="btn btn-primary" disabled={busy} style={{ minHeight: 52 }}>{busy ? L.sending : L.send}</button>
      <p role="status" aria-live="polite" className="m-0 min-h-[1.5rem] text-[15px]"
        style={{ color: res === "ok" ? "var(--primary)" : "#B3402A" }}>{text}</p>
    </form>
  );
}
