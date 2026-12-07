"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { confirmCheckin, draftCheckin, refineDraft } from "@/app/[lang]/app/daily-actions";
import { dict, type Lang } from "@/lib/i18n";
import type { DraftTask } from "@/lib/daily";
import { GEMINI_VOICE, listen, saveVoice, savedVoice, speak, voicesFor, spokenTime, sttSupported, stopSpeaking, ttsSupported, type Listener } from "@/lib/voice";

const withTimeout = <T,>(p: Promise<T>, ms = 40000) => Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
type Item = { title: string; due_local: string; suggested: string | null; remind: number | null };
const toItem = (t: DraftTask): Item => ({ title: t.title, due_local: t.due_local ?? "", suggested: t.suggested ? t.suggested_due_local : null, remind: t.remind_before_min });

export default function DailyCheckin({ lang }: { lang: Lang }) {
  const D = dict[lang].daily;
  const [text, setText] = useState("");
  const [busy, start] = useTransition();
  const [checkinId, setCheckinId] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [questions, setQuestions] = useState<string[]>([]);
  const [reply, setReply] = useState("");
  const [msg, setMsg] = useState("");
  const [pastIdx, setPastIdx] = useState<number | null>(null);
  const [savedN, setSavedN] = useState<number | null>(null);

  const V = D.voice;
  const [voiceOn, setVoiceOn] = useState(false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [spoken, setSpoken] = useState("");
  const [canVoice, setCanVoice] = useState(true);
  const [voices, setVoices] = useState<{ uri: string; name: string }[]>([]);
  const [voiceUri, setVoiceUri] = useState("");
  const voiceRef = useRef(false);
  const lis = useRef<Listener | null>(null);
  const idRef = useRef<string | null>(null);
  const itemsRef = useRef<Item[]>([]);
  useEffect(() => {
    if (!ttsSupported()) return;
    const load = () => { const l = voicesFor(lang); setVoices([{ uri: GEMINI_VOICE, name: V.natural }, ...l.map((v) => ({ uri: v.voiceURI, name: v.name }))]); setVoiceUri(savedVoice() || GEMINI_VOICE); };
    load(); window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, [lang]);
  useEffect(() => { setCanVoice(sttSupported()); return () => { voiceRef.current = false; lis.current?.stop(); stopSpeaking(); }; }, []);
  useEffect(() => { idRef.current = checkinId; itemsRef.current = items; }, [checkinId, items]);

  const num = (n: number) => new Intl.NumberFormat("en-US").format(n);
  const summary = (list: Item[], qs: string[]) => {
    const parts = list.map((t) => `${t.title}${t.due_local ? `، ${V.at} ${spokenTime(t.due_local, lang)}` : `، ${V.noTime}`}${t.remind ? `، ${V.remind.replace("{n}", num(t.remind))}` : ""}`);
    return [V.tasks + ": " + parts.join(lang === "ar" ? "؛ " : "; "), ...qs, V.ask].join(". ");
  };
  const stopVoice = useCallback(() => { voiceRef.current = false; setVoiceOn(false); setListening(false); lis.current?.stop(); stopSpeaking(); }, []);
  const say = (text: string, next?: () => void) => { setSpoken(text); if (!voiceRef.current || !ttsSupported()) { next?.(); return; } speak(text, lang, next); };

  const doConfirm = (list: Item[], id: string) => start(async () => {
    setMsg(""); setPastIdx(null);
    const r = await confirmCheckin(lang, id, list.map((i) => ({ title: i.title, due_local: i.due_local || null, remind_before_min: i.remind })));
    if (r.status === "ok") { setSavedN(r.count); say(V.saved.replace("{n}", num(r.count))); stopVoiceSoon(); }
    else if (r.status === "past") { setPastIdx(r.index); setMsg(D.past); say(V.past, listenOnce); }
    else { setMsg(D.failed); stopVoice(); }
  });
  const stopVoiceSoon = () => { voiceRef.current = false; setVoiceOn(false); setListening(false); };

  const handleSpeech = (said: string) => {
    setHeard(said); setMsg("");
    const id = idRef.current;
    start(async () => { try {
      if (!id) {
        setText(said);
        const r = await withTimeout(draftCheckin(lang, said));
        if (r.status === "ok") {
          const list = r.tasks.map(toItem);
          setCheckinId(r.checkinId); setItems(list); setQuestions(r.questions); setReply(r.reply); setMsg(r.truncated ? D.tooMany : "");
          idRef.current = r.checkinId; itemsRef.current = list;
          say(summary(list, r.questions), listenOnce);
        } else {
          const m = r.status === "empty" ? (r.reply || D.empty) : D[r.reason] + (r.detail ? ` (${r.detail})` : "");
          setMsg(m); say(m, listenOnce);
        }
        return;
      }
      const cur = itemsRef.current;
      const r = await withTimeout(refineDraft(lang, id, cur.map((i) => ({ title: i.title, due_local: i.due_local || null, suggested_due_local: null, suggested: false, remind_before_min: i.remind })), said));
      if (r.status !== "ok") { setMsg(V.fail); say(V.fail, listenOnce); return; }
      if (r.intent === "confirm") { doConfirm(cur, id); return; }
      const list = r.tasks.map(toItem);
      setItems(list); setQuestions(r.questions); setReply(r.reply); itemsRef.current = list;
      say([r.reply, summary(list, r.questions)].filter(Boolean).join(". "), listenOnce);
    } catch (e) {
      console.error("[voice] failed:", e);
      setMsg(V.fail); say(V.fail, listenOnce);
    } });
  };

  function listenOnce() {
    if (!voiceRef.current) return;
    setListening(true); setHeard("");
    lis.current = listen(lang, {
      onInterim: setHeard,
      onFinal: (t) => { setListening(false); handleSpeech(t); },
      onError: (c) => {
        setListening(false);
        if (c === "not-allowed" || c === "service-not-allowed") { setMsg(V.denied); stopVoice(); }
        else if (c === "no-speech" || c === "aborted") { if (c === "no-speech") { setMsg(V.nospeech); stopVoice(); } }
        else { setMsg(V.fail); stopVoice(); }
      },
      onEnd: () => setListening(false),
    });
  }

  const toggleVoice = () => {
    if (voiceOn) { stopVoice(); return; }
    if (!sttSupported()) { setMsg(V.unsupported); return; }
    voiceRef.current = true; setVoiceOn(true); setMsg("");
    if (idRef.current) listenOnce(); else say(V.intro, listenOnce);
  };

  const draft = () => start(async () => {
    setMsg(""); setPastIdx(null);
    let r: Awaited<ReturnType<typeof draftCheckin>>;
    try { r = await withTimeout(draftCheckin(lang, text)); } catch { setMsg(D.failed); return; }
    if (r.status === "ok") {
      setCheckinId(r.checkinId);
      setItems(r.tasks.map(toItem));
      setQuestions(r.questions); setReply(r.reply); setMsg(r.truncated ? D.tooMany : "");
    } else if (r.status === "empty") setMsg(r.reply || D.empty);
    else setMsg(D[r.reason] + (r.detail ? ` (${r.detail})` : ""));
  });

  const confirm = () => start(async () => {
    if (!checkinId) return;
    setMsg(""); setPastIdx(null);
    const r = await confirmCheckin(lang, checkinId, items.map((i) => ({ title: i.title, due_local: i.due_local || null, remind_before_min: i.remind })));
    if (r.status === "ok") setSavedN(r.count);
    else if (r.status === "past") { setPastIdx(r.index); setMsg(D.past); }
    else setMsg(D.failed);
  });

  const reset = () => { stopVoice(); setText(""); setCheckinId(null); setItems([]); setQuestions([]); setReply(""); setMsg(""); setPastIdx(null); setSavedN(null); };

  const MicBtn = (
    <button type="button" className={voiceOn ? "btn btn-primary" : "btn btn-ghost"} onClick={toggleVoice} aria-pressed={voiceOn} disabled={busy && !voiceOn}>
      🎙️ {voiceOn ? (listening ? V.listening : V.off) : V.talk}
    </button>
  );
  const Picker = voices.length > 0 ? (
    <label className="flex flex-wrap items-center gap-2 text-sm text-muted">
      {V.voice}
      <select className="field w-auto" value={voiceUri} onChange={(e) => { setVoiceUri(e.target.value); saveVoice(e.target.value); speak(V.test, lang); }}>
        {voices.map((v) => <option key={v.uri} value={v.uri}>{v.name}</option>)}
      </select>
    </label>
  ) : null;
  const Live = voiceOn ? (
    <div aria-live="polite">
      {spoken && <p className="m-0 mt-3 rounded-2xl bg-tint p-3 text-[15px]">🗣️ {spoken}</p>}
      {heard && <p className="m-0 mt-2 rounded-2xl bg-tint p-3 text-[15px]">{V.heard}: {heard}</p>}
      {busy && <p className="m-0 mt-2 text-[15px] text-muted">⏳ {D.thinking}</p>}
    </div>
  ) : null;

  if (savedN !== null) {
    return (
      <div className="soft-card rise p-5 text-center" role="status">
        <p className="m-0 mb-4 text-xl font-medium">🌿 {D.saved.replace("{n}", new Intl.NumberFormat("en-US").format(savedN))}</p>
        <p className="m-0 mb-5 text-[15px] text-muted">{D.hint}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link className="btn btn-primary" href={`/${lang}/app`}>{D.open}</Link>
          <button className="btn btn-ghost" type="button" onClick={reset}>{D.again}</button>
        </div>
      </div>
    );
  }

  if (checkinId) {
    return (
      <div className="soft-card rise p-5">
        <h2 className="m-0 mb-1 text-xl font-bold">{D.draftTitle}</h2>
        {reply && <p className="m-0 mb-3 text-[15px] text-muted">{reply}</p>}
        {questions.map((q) => <p key={q} className="m-0 mb-2 rounded-2xl bg-tint p-3 text-[15px]">{q}</p>)}
        <ul className="m-0 grid list-none gap-3 p-0">
          {items.map((it, i) => (
            <li key={i} className="grid gap-2 rounded-2xl p-3" style={{ background: "color-mix(in srgb, var(--card) 70%, transparent)", outline: pastIdx === i ? "2px solid var(--primary)" : "none" }}>
              <input className="field" value={it.title} maxLength={200} aria-label={D.taskLabel}
                onChange={(e) => setItems((a) => a.map((x, j) => j === i ? { ...x, title: e.target.value } : x))} />
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-sm text-muted" htmlFor={`t${i}`}>{D.time}</label>
                <input id={`t${i}`} type="time" className="field w-auto" dir="ltr" value={it.due_local}
                  onChange={(e) => setItems((a) => a.map((x, j) => j === i ? { ...x, due_local: e.target.value } : x))} />
                {!it.due_local && it.suggested && (
                  <button type="button" className="pill" onClick={() => setItems((a) => a.map((x, j) => j === i ? { ...x, due_local: x.suggested ?? "" } : x))}>
                    {D.suggest}: <span dir="ltr">{it.suggested}</span>
                  </button>
                )}
                {!it.due_local && !it.suggested && <span className="text-sm text-muted">{D.noTime}</span>}
                {it.remind !== null && it.due_local && <span className="text-sm text-muted">🔔 {V.remind.replace("{n}", num(it.remind))}</span>}
                <button type="button" className="pill" onClick={() => setItems((a) => a.filter((_, j) => j !== i))}>{D.remove}</button>
              </div>
            </li>
          ))}
        </ul>
        {Live}
        {msg && <p className="m-0 mt-3 text-[15px] text-primary" role="alert">{msg}</p>}
        <div className="mt-4 flex flex-wrap gap-3">
          {canVoice && MicBtn}{canVoice && Picker}
          <button className="btn btn-primary" type="button" onClick={confirm} disabled={busy || items.filter((i) => i.title.trim()).length === 0}>{busy ? D.saving : D.confirm}</button>
          <button className="btn btn-ghost" type="button" onClick={() => { stopVoice(); setCheckinId(null); setMsg(""); }} disabled={busy}>{D.edit}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="soft-card rise p-5">
      <textarea className="field w-full" rows={4} maxLength={1500} value={text} onChange={(e) => setText(e.target.value)} placeholder={D.ph} aria-label={D.title} style={{ minHeight: 120 }} />
      {Live}
      {msg && <p className="m-0 mt-3 text-[15px] text-primary" role="alert">{msg}</p>}
      {!canVoice && <p className="m-0 mt-3 text-sm text-muted">{V.unsupported}</p>}
      <div className="mt-3 flex flex-wrap gap-3">{canVoice && MicBtn}{canVoice && Picker}<button className="btn btn-primary" type="button" onClick={draft} disabled={busy || text.trim().length < 2}>{busy ? D.thinking : D.start}</button></div>
    </div>
  );
}
