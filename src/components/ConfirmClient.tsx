"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { dict, type Lang } from "@/lib/i18n";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";

const TYPES = ["recovery", "signup", "email", "invite", "magiclink", "email_change"] as const;
type OtpType = (typeof TYPES)[number];

// The email link opens this page; the token is only used when the person presses the button,
// so mail scanners that pre-open links cannot use it up.
export default function ConfirmClient({ lang }: { lang: Lang }) {
  const R = dict[lang].recovery;
  const router = useRouter();
  const q = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function go() {
    const token_hash = q.get("token_hash") || "";
    const type = (q.get("type") || "") as OtpType;
    if (!supabaseConfigured || !token_hash || !TYPES.includes(type)) { setErr(R.cError); return; }
    setBusy(true); setErr("");
    const { error } = await createClient().auth.verifyOtp({ token_hash, type });
    if (error) { setErr(R.cError); setBusy(false); return; }
    router.push(type === "recovery" ? `/${lang}/reset` : `/${lang}/app`);
    router.refresh();
  }

  return (
    <div>
      <h1 className="m-0 mb-2 text-4xl font-extrabold leading-snug">{R.cTitle}</h1>
      <p className="mb-7 text-[17px] text-muted">{R.cSub}</p>
      <button type="button" className="btn btn-primary w-full" style={{ minHeight: 52 }} onClick={go} disabled={busy}>{busy ? R.wait : R.cBtn}</button>
      <p role="alert" className="mt-4 min-h-[1.5rem] text-[15px]" style={{ color: "#B3402A" }}>{err}</p>
    </div>
  );
}
