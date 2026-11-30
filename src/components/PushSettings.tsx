"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { dict, type Lang } from "@/lib/i18n";

function keyToBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
function platformOf() {
  const ua = navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  if (/android/i.test(ua)) return "android";
  return "desktop";
}

export default function PushSettings({ lang }: { lang: Lang }) {
  const P = dict[lang].reminders;
  const [supported, setSupported] = useState(true);
  const [needsInstall, setNeedsInstall] = useState(false);
  const [on, setOn] = useState(false);
  const [denied, setDenied] = useState(false);
  const [emailOn, setEmailOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const ok = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    const ios = platformOf() === "ios";
    setSupported(ok || ios);
    setNeedsInstall(ios && !standalone);
    if (ok) {
      setDenied(Notification.permission === "denied");
      navigator.serviceWorker.getRegistration("/sw.js").then((r) => r?.pushManager.getSubscription()).then((s) => setOn(!!s)).catch(() => {});
    }
    const sb = createClient();
    sb.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: p } = await sb.from("profiles").select("email_reminders").eq("id", data.user.id).maybeSingle();
      setEmailOn(p?.email_reminders ?? true);
    }).catch(() => {});
  }, []);

  async function enable() {
    setBusy(true); setMsg("");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setDenied(perm === "denied"); setMsg(P.permNo); return; }
      const reg = (await navigator.serviceWorker.getRegistration("/sw.js")) ?? (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;
      const sb = createClient();
      const { data: pub } = await sb.rpc("push_public_key");
      if (!pub) { setMsg(P.notReady); return; }
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(pub as string) });
      const j = sub.toJSON();
      const { error } = await sb.rpc("push_register", { p_endpoint: j.endpoint, p_p256dh: j.keys?.p256dh, p_auth: j.keys?.auth, p_platform: platformOf(), p_label: navigator.userAgent.slice(0, 60) });
      if (error) { setMsg(P.error); return; }
      setOn(true); setMsg(P.enabled);
    } catch { setMsg(P.error); } finally { setBusy(false); }
  }

  async function disable() {
    setBusy(true); setMsg("");
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) { await createClient().from("push_subscriptions").delete().eq("endpoint", sub.endpoint); await sub.unsubscribe(); }
      setOn(false); setMsg(P.disabled);
    } catch { setMsg(P.error); } finally { setBusy(false); }
  }

  async function toggleEmail() {
    if (emailOn === null) return;
    const next = !emailOn; setEmailOn(next); setMsg("");
    const sb = createClient();
    const { data } = await sb.auth.getUser();
    if (!data.user) return;
    const { error } = await sb.from("profiles").update({ email_reminders: next }).eq("id", data.user.id);
    if (error) { setEmailOn(!next); setMsg(P.error); }
  }

  return (
    <details className="soft-card rise group mb-8" style={{ ["--i" as string]: 4 }}>
      <summary className="flex min-h-[56px] cursor-pointer list-none items-center gap-3 px-6 text-lg font-bold text-primary">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-tint text-base" aria-hidden="true">🔔</span>
        {P.title}
      </summary>
      <div className="grid gap-5 px-6 pb-6">
        <p className="m-0 text-[15px] text-muted">{P.lead}</p>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-tint p-4">
          <div className="min-w-0 flex-1"><b className="block">{P.push}</b><span className="text-sm text-muted">{needsInstall ? P.installFirst : denied ? P.blocked : !supported ? P.unsupported : P.pushHint}</span></div>
          {supported && !needsInstall && !denied && (
            <button type="button" className={on ? "pill" : "btn btn-primary"} onClick={on ? disable : enable} disabled={busy}>{on ? P.turnOff : P.turnOn}</button>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-tint p-4">
          <div className="min-w-0 flex-1"><b className="block">{P.email}</b><span className="text-sm text-muted">{P.emailHint}</span></div>
          <button type="button" role="switch" aria-checked={!!emailOn} aria-label={P.email} onClick={toggleEmail} disabled={emailOn === null}
            className={`relative h-8 w-14 rounded-full transition-colors ${emailOn ? "bg-primary" : "bg-border"}`}>
            <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${emailOn ? "end-1" : "start-1"}`} />
          </button>
        </div>
        {msg && <p role="status" className="m-0 text-[15px] font-bold text-primary">{msg}</p>}
      </div>
    </details>
  );
}
