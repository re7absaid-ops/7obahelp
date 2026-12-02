import { NextResponse } from "next/server";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

const ALLOWED = [60, 1440]; // 1 hour, tomorrow (same time)
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Called from the notification action buttons (service worker, same-origin with the session cookie).
export async function POST(req: Request) {
  if (!supabaseConfigured) return NextResponse.json({ ok: false }, { status: 503 });
  let body: { step?: unknown; minutes?: unknown } = {};
  try { body = await req.json(); } catch { /* ignore */ }
  const step = String(body.step ?? "");
  const minutes = Number(body.minutes);
  if (!UUID.test(step) || !ALLOWED.includes(minutes)) return NextResponse.json({ ok: false }, { status: 400 });
  const supabase = createClient();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return NextResponse.json({ ok: false }, { status: 401 });
  const until = new Date(Date.now() + minutes * 60000).toISOString();
  const { data, error } = await supabase.from("steps").update({ snoozed_until: until }).eq("id", step).eq("done", false).select("id");
  if (error || !data?.length) return NextResponse.json({ ok: false }, { status: 404 });
  return NextResponse.json({ ok: true, until });
}
