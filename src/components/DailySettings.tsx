"use client";
import { useState } from "react";
import { saveCheckinSettings } from "@/app/[lang]/app/daily-actions";
import { dict, type Lang } from "@/lib/i18n";

export type CheckinSettings = { morning_time: string | null; evening_time: string | null; remind_before_min: number; enabled: boolean };

export default function DailySettings({ lang, initial }: { lang: Lang; initial: CheckinSettings }) {
  const D = dict[lang].daily;
  const [ok, setOk] = useState(false);
  const hm = (v: string | null) => (v ? v.slice(0, 5) : "");
  return (
    <details className="soft-card mt-6 px-5 py-1">
      <summary className="flex min-h-[48px] cursor-pointer list-none items-center text-[15px] font-bold text-muted">{D.settings}</summary>
      <form action={async (fd) => { setOk(false); await saveCheckinSettings(fd); setOk(true); }} className="grid gap-3 pb-5">
        <input type="hidden" name="lang" value={lang} />
        <p className="m-0 text-sm text-muted">{D.soon}</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1 text-sm font-bold text-muted">{D.morning}<input className="field" type="time" name="morning_time" dir="ltr" defaultValue={hm(initial.morning_time)} /></label>
          <label className="grid gap-1 text-sm font-bold text-muted">{D.evening}<input className="field" type="time" name="evening_time" dir="ltr" defaultValue={hm(initial.evening_time)} /></label>
          <label className="grid gap-1 text-sm font-bold text-muted">{D.before}
            <select className="field" name="remind_before_min" defaultValue={String(initial.remind_before_min)}>
              {[0, 5, 10, 15, 30, 60].map((m) => <option key={m} value={m}>{m} {D.min}</option>)}
            </select>
          </label>
        </div>
        <label className="flex min-h-[44px] items-center gap-3 text-[15px]"><input type="checkbox" name="enabled" defaultChecked={initial.enabled} className="h-5 w-5" />{D.enabled}</label>
        <div className="flex items-center gap-3"><button className="btn btn-primary" type="submit">{D.save}</button>{ok && <span role="status" className="text-sm text-primary">{D.saved2}</span>}</div>
      </form>
    </details>
  );
}
