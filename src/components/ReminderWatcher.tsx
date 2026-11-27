"use client";
import { useCallback, useEffect, useState } from "react";
import { dict, type Lang } from "@/lib/i18n";

export type DueStep = { id: string; title: string; goal: string; due_at: string; remind_before_min: number };
const KEY = "7oba-notified";

export default function ReminderWatcher({ steps, lang }: { steps: DueStep[]; lang: Lang }) {
  const R = dict[lang].remind;
  const [perm, setPerm] = useState<NotificationPermission | "unsupported">("unsupported");
  const [alerts, setAlerts] = useState<DueStep[]>([]);

  useEffect(() => { if ("Notification" in window) setPerm(Notification.permission); }, []);

  const check = useCallback(() => {
    let seen: string[] = [];
    try { seen = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch {}
    const now = Date.now();
    const fresh: DueStep[] = [];
    for (const s of steps) {
      const due = new Date(s.due_at).getTime();
      const id = `${s.id}|${s.due_at}|${s.remind_before_min}`;
      if (now >= due - s.remind_before_min * 60000 && now < due + 6 * 3600000 && !seen.includes(id)) {
        fresh.push(s); seen.push(id);
        try { if ("Notification" in window && Notification.permission === "granted") new Notification(`${R.due}: ${s.title}`, { body: s.goal, tag: id }); } catch {}
      }
    }
    if (fresh.length) {
      try { localStorage.setItem(KEY, JSON.stringify(seen.slice(-200))); } catch {}
      setAlerts((a) => [...a, ...fresh.filter((f) => !a.some((x) => x.id === f.id))]);
    }
  }, [steps, R.due]);

  useEffect(() => { check(); const t = setInterval(check, 20000); return () => clearInterval(t); }, [check]);

  return (
    <div className="mb-6 grid gap-3">
      {alerts.map((a) => (
        <div key={a.id} role="alert" className="flex items-center gap-3 rounded-2xl border border-primary bg-tint p-4">
          <span aria-hidden="true">⏰</span>
          <span className="min-w-0 flex-1 break-words text-[15px]"><b>{R.due}:</b> {a.title}</span>
          <button type="button" className="pill" onClick={() => setAlerts((x) => x.filter((y) => y.id !== a.id))}>{R.dismiss}</button>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
        {perm === "default" && (
          <button type="button" className="pill" onClick={async () => setPerm(await Notification.requestPermission())}>{R.enable}</button>
        )}
        {perm === "granted" && <span>✓ {R.enabled}</span>}
        {perm === "denied" && <span>{R.denied}</span>}
        <span>{R.note}</span>
      </div>
    </div>
  );
}
