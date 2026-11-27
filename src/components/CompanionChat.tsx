"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { clearCompanion, sendCompanionMessage } from "@/app/[lang]/app/companion-actions";
import { dict, type Lang } from "@/lib/i18n";

export type Msg = { id: string; role: "user" | "assistant"; content: string };

export default function CompanionChat({ lang, initial }: { lang: Lang; initial: Msg[] }) {
  const L = dict[lang].companion;
  const [msgs, setMsgs] = useState<Msg[]>(initial);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setMsgs(initial); }, [initial]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [msgs, pending]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const m = text.trim();
    if (!m || pending) return;
    setErr(""); setText("");
    setMsgs((x) => [...x, { id: `tmp-${Date.now()}`, role: "user", content: m }]);
    const fd = new FormData();
    fd.set("lang", lang); fd.set("message", m);
    start(async () => {
      try {
        const r = await sendCompanionMessage(fd);
        if (r.status === "no_key") setErr(L.noKey);
        else if (r.status === "rate") setErr(L.rate);
        else if (r.status === "error") setErr(r.code ? `${L.error} (${r.code})` : L.error);
      } catch { setErr(L.error); }
    });
  }

  async function wipe() {
    const fd = new FormData(); fd.set("lang", lang);
    await clearCompanion(fd);
    setMsgs([]); setConfirm(false);
  }

  return (
    <div className="rounded-xl3 border border-border bg-card p-4 md:p-6">
      <div className="max-h-[55vh] min-h-[220px] overflow-y-auto pe-1" aria-live="polite">
        {msgs.length === 0 && <p className="m-0 p-4 text-muted">{L.empty}</p>}
        <ul className="m-0 grid list-none gap-3 p-0">
          {msgs.map((m) => (
            <li key={m.id} className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-[15px] ${m.role === "user" ? "justify-self-start bg-tint" : "justify-self-end bg-peach"}`}
              style={m.role === "assistant" ? { color: "var(--onpeach)" } : undefined}>
              <span className="mb-1 block text-xs font-bold text-muted" style={m.role === "assistant" ? { color: "var(--onpeach)", opacity: 0.75 } : undefined}>
                {m.role === "user" ? L.you : L.bot}
              </span>
              {m.content}
            </li>
          ))}
          {pending && <li className="justify-self-end rounded-2xl bg-peach px-4 py-3 text-[15px]" style={{ color: "var(--onpeach)" }}>{L.thinking}…</li>}
        </ul>
        <div ref={endRef} />
      </div>

      <form onSubmit={submit} className="mt-4 flex flex-wrap gap-2">
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={2000} placeholder={L.ph} aria-label={L.ph}
          className="field min-w-0 flex-1 py-3" style={{ minHeight: 56 }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(e); } }} />
        <button className="btn btn-primary" type="submit" disabled={pending || !text.trim()}>{L.send}</button>
      </form>
      <p role="status" className="m-0 mt-3 min-h-[1.5rem] text-[15px]" style={{ color: "#B3402A" }}>{err}</p>
      <p className="m-0 mt-1 text-sm text-muted">{L.privacy}</p>

      {msgs.length > 0 && (
        <div className="mt-4 border-t border-border pt-4">
          {confirm ? (
            <div className="flex flex-wrap gap-2">
              <button className="btn" style={{ background: "#B3402A", color: "#fff" }} type="button" onClick={wipe}>{L.confirmClear}</button>
              <button className="btn btn-ghost" type="button" onClick={() => setConfirm(false)}>{L.cancel}</button>
            </div>
          ) : (
            <button className="pill" type="button" onClick={() => setConfirm(true)}>{L.clear}</button>
          )}
        </div>
      )}
    </div>
  );
}
