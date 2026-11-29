"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { setTimezone } from "@/app/[lang]/app/actions";

// Keeps the saved time zone equal to the device's, and refreshes the summary when the user comes back to the tab
export default function TimezoneSync({ current }: { current: string | null }) {
  const router = useRouter();
  const tried = useRef(false);
  const last = useRef(Date.now());

  useEffect(() => {
    if (tried.current) return;
    tried.current = true;
    let tz = "";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch {}
    if (tz && tz !== current) setTimezone(tz).then(() => router.refresh()).catch(() => {});
  }, [current, router]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - last.current < 30000) return;
      last.current = Date.now();
      router.refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [router]);

  return null;
}
