"use client";
import { useEffect, useState } from "react";
import { dict, type Lang } from "@/lib/i18n";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

export default function InstallButton({ lang }: { lang: Lang }) {
  const I = dict[lang].install;
  const [evt, setEvt] = useState<BIPEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) { setInstalled(true); return; }
    const ua = navigator.userAgent;
    setIos(/iphone|ipad|ipod/i.test(ua) || (ua.includes("Mac") && navigator.maxTouchPoints > 1));
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as BIPEvent); };
    const onInstalled = () => { setInstalled(true); setEvt(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  if (installed || (!evt && !ios)) return null;

  async function install() {
    if (evt) {
      await evt.prompt();
      const c = await evt.userChoice;
      if (c.outcome === "accepted") setInstalled(true);
      setEvt(null);
    } else setHelp((h) => !h);
  }

  return (
    <div className="relative">
      <button type="button" className="pill" onClick={install} aria-expanded={evt ? undefined : help}>
        <span aria-hidden="true" className="me-2">⬇</span>{I.btn}
      </button>
      {help && !evt && (
        <p role="status" className="soft-card absolute end-0 top-[52px] z-30 m-0 w-[260px] p-4 text-sm leading-relaxed shadow-lg">{I.ios}</p>
      )}
    </div>
  );
}
