// Browser-only voice helpers: Web Speech API (no keys, nothing is sent to our servers except the final text).
/* eslint-disable @typescript-eslint/no-explicit-any */
export const sttSupported = () => typeof window !== "undefined" && Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
export const ttsSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;

export type Listener = { stop: () => void };

export function listen(lang: "ar" | "en", cb: { onInterim?: (t: string) => void; onFinal: (t: string) => void; onError: (code: string) => void; onEnd: () => void }): Listener {
  const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  const rec = new Ctor();
  rec.lang = lang === "ar" ? "ar-SA" : "en-US";
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;
  let finalText = "";
  let delivered = false;
  rec.onresult = (e: any) => {
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) finalText += r[0].transcript; else interim += r[0].transcript;
    }
    if (interim) cb.onInterim?.(finalText + interim);
  };
  rec.onerror = (e: any) => { delivered = true; cb.onError(String(e?.error ?? "error")); };
  rec.onend = () => {
    if (!delivered && finalText.trim()) { delivered = true; cb.onFinal(finalText.trim()); }
    else if (!delivered) cb.onError("no-speech");
    cb.onEnd();
  };
  rec.start();
  return { stop: () => { try { rec.stop(); } catch {} } };
}

export function speak(text: string, lang: "ar" | "en", onEnd?: () => void) {
  if (!ttsSupported() || !text.trim()) { onEnd?.(); return; }
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === "ar" ? "ar-SA" : "en-US";
  const v = synth.getVoices().find((x) => x.lang.toLowerCase().startsWith(lang));
  if (v) u.voice = v;
  u.rate = 0.95;
  let done = false;
  // Some browsers never fire onend (no voice for the language, blocked audio): never let the conversation stall
  let timer: ReturnType<typeof setTimeout> | undefined;
  const finish = () => { if (!done) { done = true; if (timer) clearTimeout(timer); onEnd?.(); } };
  u.onend = finish; u.onerror = finish;
  timer = setTimeout(finish, Math.min(45000, 3000 + text.length * 110));
  synth.speak(u);
}

export const stopSpeaking = () => { if (ttsSupported()) window.speechSynthesis.cancel(); };

// "16:30" -> "4:30 مساءً" / "4:30 PM", spoken-friendly
export function spokenTime(hhmm: string, lang: "ar" | "en") {
  const [h, m] = hhmm.split(":").map(Number);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const mm = m === 0 ? "" : `:${String(m).padStart(2, "0")}`;
  if (lang === "en") return `${h12}${mm} ${h >= 12 ? "PM" : "AM"}`;
  return `${h12}${mm} ${h >= 12 ? (h >= 18 ? "مساءً" : "ظهرًا") : "صباحًا"}`;
}
