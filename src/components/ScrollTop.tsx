"use client";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/i18n";

// Floating "back to top" button, shown after scrolling down
export default function ScrollTop({ lang }: { lang: Lang }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 500);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const label = lang === "ar" ? "العودة إلى أعلى الصفحة" : "Back to top";
  return (
    <button type="button" aria-label={label} title={label} tabIndex={show ? 0 : -1} aria-hidden={!show}
      onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
      className="fixed z-40 flex h-12 w-12 items-center justify-center rounded-full border-0 text-onp transition-all duration-300"
      style={{ insetInlineEnd: 16, bottom: 20, background: "var(--primary)", boxShadow: "0 14px 30px -12px color-mix(in srgb, var(--primary) 80%, transparent)", opacity: show ? 1 : 0, transform: show ? "none" : "translateY(14px)", pointerEvents: show ? "auto" : "none", cursor: "pointer" }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5" /><path d="m5 12 7-7 7 7" /></svg>
    </button>
  );
}
