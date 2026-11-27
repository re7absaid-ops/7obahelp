"use client";
import { useState } from "react";
import { dict, type Lang } from "@/lib/i18n";

export default function PasswordField({ id, name, lang, minLength, autoComplete }: {
  id: string; name: string; lang: Lang; minLength?: number; autoComplete?: string;
}) {
  const f = dict[lang].form;
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <input id={id} name={name} className="field" style={{ paddingRight: 56 }} dir="ltr" required
        type={shown ? "text" : "password"} minLength={minLength} autoComplete={autoComplete} />
      <button type="button" onClick={() => setShown((v) => !v)} aria-pressed={shown} aria-label={shown ? f.hide : f.show} title={shown ? f.hide : f.show}
        className="absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-muted hover:bg-tint" style={{ right: 4 }}>
        {shown ? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.9 10.9 0 0 1 12 20c-7 0-10-8-10-8a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A10.7 10.7 0 0 1 12 4c7 0 10 8 10 8a18.5 18.5 0 0 1-2.2 3.2" /><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2" /><path d="M2 2l20 20" /></svg>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3-8 10-8 10 8 10 8-3 8-10 8S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>
        )}
      </button>
    </div>
  );
}
