import { NextResponse } from "next/server";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

export const maxDuration = 30;
export const dynamic = "force-dynamic";

const MODEL = (process.env.GEMINI_TTS_MODEL || "gemini-3.8-flash-tts").trim();
const VOICE = (process.env.GEMINI_TTS_VOICE || "Kore").trim();
const hits = new Map<string, number[]>(); // best-effort per-instance limiter
const LIMIT = 60;

function wav(pcm: Buffer, rate = 24000) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8); h.write("fmt ", 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

export async function POST(req: Request) {
  if (!supabaseConfigured) return NextResponse.json({ error: "off" }, { status: 503 });
  const { data } = await createClient().auth.getUser();
  if (!data.user) return NextResponse.json({ error: "auth" }, { status: 401 });
  const key = (process.env.GEMINI_API_KEY || "").trim().replace(/^["']|["']$/g, "");
  if (!key) return NextResponse.json({ error: "nokey" }, { status: 503 });

  const now = Date.now();
  const mine = (hits.get(data.user.id) ?? []).filter((t) => now - t < 3600000);
  if (mine.length >= LIMIT) return NextResponse.json({ error: "rate" }, { status: 429 });
  mine.push(now); hits.set(data.user.id, mine);

  let text = "";
  try { text = String((await req.json())?.text ?? "").trim().slice(0, 500); } catch {}
  if (text.length < 2) return NextResponse.json({ error: "input" }, { status: 400 });

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      signal: ctrl.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text }] }],
        generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } },
      }),
    });
    if (!res.ok) {
      let d = ""; try { d = String((await res.json())?.error?.message ?? "").slice(0, 160); } catch {}
      console.error("[tts] gemini", res.status, d);
      return NextResponse.json({ error: "upstream", status: res.status }, { status: 502 });
    }
    const j = await res.json();
    const part = j?.candidates?.[0]?.content?.parts?.find((p: { inlineData?: unknown }) => p.inlineData)?.inlineData as { data?: string; mimeType?: string } | undefined;
    if (!part?.data) { console.error("[tts] no audio in response"); return NextResponse.json({ error: "empty" }, { status: 502 }); }
    let buf: Buffer = Buffer.from(part.data, "base64");
    const mime = (part.mimeType || "").toLowerCase();
    if (!mime.includes("wav") && !buf.subarray(0, 4).equals(Buffer.from("RIFF"))) buf = wav(buf);
    return new NextResponse(new Uint8Array(buf), { headers: { "content-type": "audio/wav", "cache-control": "private, max-age=3600" } });
  } catch (e) {
    console.error("[tts] failed", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "failed" }, { status: 502 });
  } finally {
    clearTimeout(timer);
  }
}
