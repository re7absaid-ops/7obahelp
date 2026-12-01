"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { dict, type Lang } from "@/lib/i18n";

type Bubble = { x: number; y: number; r: number; vy: number; amp: number; ph: number; gold: boolean; born: number };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; c: string };
const DURATION = 30;
const BEST_KEY = "7oba-bubbles-best";

export default function CalmBubbles({ lang }: { lang: Lang }) {
  const P = dict[lang].play;
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const st = useRef({ bubbles: [] as Bubble[], sparks: [] as Spark[], w: 0, h: 0, t: 0, left: DURATION, endAt: 0, score: 0, spawn: 0, raf: 0, last: 0, playing: false, colors: ["#8FA99A", "#E6A58B", "#315B4B"] });
  const [phase, setPhase] = useState<"idle" | "playing" | "done">("idle");
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(DURATION);
  const [best, setBest] = useState(0);

  useEffect(() => { try { setBest(Number(localStorage.getItem(BEST_KEY)) || 0); } catch {} }, []);

  const resize = useCallback(() => {
    const c = cv.current, w = wrap.current; if (!c || !w) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = w.clientWidth, ch = window.innerWidth < 640 ? 400 : 460;
    c.width = cw * dpr; c.height = ch * dpr; c.style.width = cw + "px"; c.style.height = ch + "px";
    c.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
    st.current.w = cw; st.current.h = ch;
  }, []);
  useEffect(() => { resize(); const ro = new ResizeObserver(resize); if (wrap.current) ro.observe(wrap.current); return () => ro.disconnect(); }, [resize]);

  const pop = useCallback((i: number) => {
    const s = st.current, b = s.bubbles[i]; if (!b) return;
    s.bubbles.splice(i, 1);
    const pts = b.gold ? 5 : 1;
    s.score += pts; setScore(s.score);
    for (let k = 0; k < (b.gold ? 16 : 9); k++) {
      const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 120;
      s.sparks.push({ x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: b.gold ? "#EBC26B" : s.colors[k % 3] });
    }
    try { navigator.vibrate?.(8); } catch {}
  }, []);

  const finish = useCallback(() => {
    const s = st.current; s.playing = false; cancelAnimationFrame(s.raf);
    setPhase("done");
    try { const b = Number(localStorage.getItem(BEST_KEY)) || 0; if (s.score > b) { localStorage.setItem(BEST_KEY, String(s.score)); setBest(s.score); } } catch {}
  }, []);

  const frame = useCallback((now: number) => {
    const s = st.current, c = cv.current, ctx = c?.getContext("2d"); if (!c || !ctx || !s.playing) return;
    const dt = Math.min((now - s.last) / 1000, 0.05); s.last = now; s.t += dt;
    const prevLeft = Math.ceil(s.left); s.left = (s.endAt - now) / 1000;
    if (Math.ceil(s.left) !== prevLeft) setLeft(Math.max(0, Math.ceil(s.left)));
    if (s.left <= 0) { finish(); return; }
    s.spawn -= dt;
    if (s.spawn <= 0) {
      const gold = Math.random() < 0.1, r = gold ? 26 : 26 + Math.random() * 30;
      s.bubbles.push({ x: r + Math.random() * (s.w - r * 2), y: s.h + r, r, vy: 50 + Math.random() * 60 + (DURATION - s.left) * 1.6, amp: 10 + Math.random() * 22, ph: Math.random() * 6.28, gold, born: s.t });
      s.spawn = Math.max(0.28, 0.7 - (DURATION - s.left) * 0.012);
    }
    s.bubbles.forEach((b) => { b.y -= b.vy * dt; });
    s.bubbles = s.bubbles.filter((b) => b.y + b.r > -10);
    s.sparks.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 140 * dt; p.life -= dt * 1.8; });
    s.sparks = s.sparks.filter((p) => p.life > 0);

    ctx.clearRect(0, 0, s.w, s.h);
    for (const b of s.bubbles) {
      const x = b.x + Math.sin(s.t * 1.4 + b.ph) * b.amp * 0.4, y = b.y;
      const g = ctx.createRadialGradient(x - b.r * 0.35, y - b.r * 0.35, b.r * 0.1, x, y, b.r);
      if (b.gold) { g.addColorStop(0, "rgba(255,244,214,.95)"); g.addColorStop(1, "rgba(235,194,107,.75)"); }
      else { g.addColorStop(0, "rgba(255,255,255,.85)"); g.addColorStop(0.55, "rgba(143,169,154,.38)"); g.addColorStop(1, "rgba(49,91,75,.42)"); }
      ctx.beginPath(); ctx.arc(x, y, b.r, 0, 6.2832); ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = 1.6; ctx.strokeStyle = b.gold ? "rgba(217,130,104,.7)" : "rgba(255,255,255,.7)"; ctx.stroke();
      ctx.beginPath(); ctx.arc(x - b.r * 0.35, y - b.r * 0.38, b.r * 0.16, 0, 6.2832); ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.fill();
      (b as Bubble & { dx?: number }).dx = x;
    }
    for (const p of s.sparks) { ctx.globalAlpha = Math.max(0, p.life); ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, 6.2832); ctx.fillStyle = p.c; ctx.fill(); }
    ctx.globalAlpha = 1;
    s.raf = requestAnimationFrame(frame);
  }, [finish]);

  function start() {
    const s = st.current, cs = getComputedStyle(document.documentElement);
    s.colors = [cs.getPropertyValue("--sec").trim() || "#8FA99A", cs.getPropertyValue("--acc").trim() || "#E6A58B", cs.getPropertyValue("--primary").trim() || "#315B4B"];
    s.bubbles = []; s.sparks = []; s.t = 0; s.left = DURATION; s.score = 0; s.spawn = 0.2; s.playing = true; s.last = performance.now(); s.endAt = s.last + DURATION * 1000;
    setScore(0); setLeft(DURATION); setPhase("playing");
    cancelAnimationFrame(s.raf); s.raf = requestAnimationFrame(frame);
    wrap.current?.focus();
  }
  useEffect(() => () => { st.current.playing = false; cancelAnimationFrame(st.current.raf); }, []);

  function hit(e: React.PointerEvent) {
    const s = st.current; if (!s.playing || !cv.current) return;
    const rect = cv.current.getBoundingClientRect(), px = e.clientX - rect.left, py = e.clientY - rect.top;
    for (let i = s.bubbles.length - 1; i >= 0; i--) {
      const b = s.bubbles[i], x = (b as Bubble & { dx?: number }).dx ?? b.x;
      if ((px - x) ** 2 + (py - b.y) ** 2 <= (b.r + 10) ** 2) { pop(i); break; }
    }
  }
  function key(e: React.KeyboardEvent) {
    if ((e.key === " " || e.key === "Enter") && st.current.playing) {
      e.preventDefault();
      const s = st.current; let idx = -1, top = Infinity;
      s.bubbles.forEach((b, i) => { if (b.y > 0 && b.y < top) { top = b.y; idx = i; } });
      if (idx >= 0) pop(idx);
    }
  }

  const msg = score >= 40 ? P.endHigh : score >= 18 ? P.endMid : P.endLow;
  return (
    <section className="soft-card rise p-6 md:p-8" style={{ ["--i" as string]: 2 }} aria-label={P.gameTitle}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="m-0 text-2xl font-semibold md:text-3xl">{P.gameTitle}</h2><p className="m-0 text-[15px] text-muted">{P.gameLead}</p></div>
        <div className="flex gap-2 text-sm font-medium" aria-live="polite">
          <span className="rounded-full bg-tint px-4 py-2 text-primary">{P.score}: {score}</span>
          <span className="rounded-full bg-tint px-4 py-2 text-primary">{left} {P.sec}</span>
          <span className="rounded-full bg-tint px-4 py-2 text-muted">{P.best}: {best}</span>
        </div>
      </div>
      <div ref={wrap} tabIndex={0} onKeyDown={key} role="application" aria-label={P.gameAria}
        className="relative overflow-hidden rounded-[28px] outline-none focus-visible:ring-2 focus-visible:ring-primary"
        style={{ background: "linear-gradient(180deg, color-mix(in srgb, var(--tint) 90%, var(--sec)), color-mix(in srgb, var(--card) 80%, var(--acc)))", touchAction: "manipulation" }}>
        <canvas ref={cv} onPointerDown={hit} className="block w-full" aria-hidden="true" />
        {phase !== "playing" && (
          <div className="absolute inset-0 flex items-center justify-center p-6" style={{ background: "color-mix(in srgb, var(--card) 55%, transparent)", backdropFilter: "blur(6px)" }}>
            <div className="max-w-[320px] text-center">
              {phase === "done" && (<><p className="m-0 text-5xl font-semibold text-primary">{score}</p><p className="mb-5 mt-2 text-lg font-medium">{msg}</p></>)}
              {phase === "idle" && <p className="mb-5 mt-0 text-lg font-medium">{P.idle}</p>}
              <button type="button" className="btn cta-glow px-9 text-lg text-onp" onClick={start}>{phase === "done" ? P.again : P.start}</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
