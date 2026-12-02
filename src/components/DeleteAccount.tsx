"use client";
import { useState } from "react";
import { deleteAccount } from "@/app/[lang]/app/actions";
import { dict, type Lang } from "@/lib/i18n";

export default function DeleteAccount({ lang }: { lang: Lang }) {
  const L = dict[lang].legal;
  const [v, setV] = useState("");
  return (
    <details className="soft-card mt-6 px-5 py-1">
      <summary className="flex min-h-[48px] cursor-pointer list-none items-center text-[15px] font-bold text-muted">{L.deleteTitle}</summary>
      <form action={deleteAccount} className="grid gap-3 pb-5">
        <input type="hidden" name="lang" value={lang} />
        <p className="m-0 text-[15px] text-muted">{L.deleteBody}</p>
        <input name="confirm" className="field" dir="ltr" value={v} onChange={(e) => setV(e.target.value)} placeholder="DELETE" autoComplete="off" aria-label={L.deleteHint} />
        <p className="m-0 text-sm text-muted">{L.deleteHint}</p>
        <div>
          <button type="submit" className="btn" disabled={v.trim().toUpperCase() !== "DELETE"} style={{ background: "#B3402A", color: "#fff", opacity: v.trim().toUpperCase() === "DELETE" ? 1 : 0.45 }}>{L.deleteBtn}</button>
        </div>
      </form>
    </details>
  );
}
