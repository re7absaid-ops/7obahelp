// 7oba reminders dispatcher: Web Push + email. Called every minute by pg_cron (public.push_tick) with x-cron-secret.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const APP_URL = (Deno.env.get("APP_URL") ?? "https://7obahelp-k3od.vercel.app").replace(/\/$/, "");
const SMTP_USER = Deno.env.get("SMTP_USER") ?? "7oba4u@gmail.com";
const SMTP_PASS = Deno.env.get("SMTP_PASS");

const b64url = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
// RFC 2047 subject (base64 encoded-words, split on character boundaries) and base64 MIME bodies,
// so Arabic renders correctly in every mail client.
const enc = new TextEncoder();
const b64 = (u: Uint8Array) => { let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
// ASCII-only subjects: some clients mangle non-ASCII headers from this SMTP library; the body stays fully localized.
const SUBJECTS: Record<string, string> = {
  before: "7oba | Reminder for your step",
  due: "7oba | Time for your step",
  overdue: "7oba | One small step is enough",
  repeat: "7oba | Your reminder again",
};
const b64Body = (t: string) => (b64(enc.encode(t)).match(/.{1,76}/g) ?? []).join("\r\n");
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });

async function ensureVapid() {
  const cur = await sb.rpc("push_get_vapid");
  if (cur.data) return cur.data as { public: string; subject: string; private_jwk: string };
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const raw = new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey));
  const jwk = await crypto.subtle.exportKey("jwk", kp.privateKey);
  await sb.rpc("push_store_vapid", { p_public: b64url(raw), p_private_jwk: JSON.stringify(jwk) });
  const again = await sb.rpc("push_get_vapid");
  return again.data as { public: string; subject: string; private_jwk: string };
}

type Row = { log_id: number; step_id: string; user_id: string; kind: string; fire_at: string; title: string; goal_title: string; due_at: string; tz: string | null; lang: string | null; attempts: number };

function texts(r: Row) {
  const ar = r.lang !== "en";
  const mins = Math.max(0, Math.round((new Date(r.due_at).getTime() - new Date(r.fire_at).getTime()) / 60000));
  let head: string, body: string;
  if (r.kind === "before") {
    const when = ar ? (mins >= 1440 ? "غدًا في هذا الوقت" : mins >= 60 ? "بعد ساعة" : `بعد ${mins} دقائق`) : (mins >= 1440 ? "tomorrow at this time" : mins >= 60 ? "in an hour" : `in ${mins} minutes`);
    head = ar ? "تذكير بخطوتك" : "A reminder for your step"; body = `${r.title} (${when})`;
  } else if (r.kind === "due") { head = ar ? "حان موعد خطوتك" : "It's time for your step"; body = r.title; }
  else if (r.kind === "overdue") { head = ar ? "لا بأس، خطوة صغيرة الآن تكفي" : "No worries, one small step is enough"; body = r.title; }
  else { head = ar ? "ذكّرناك مجددًا كما طلبت" : "Here's your reminder again"; body = r.title; }
  return { ar, head, body };
}

function emailHtml(r: Row, t: { ar: boolean; head: string; body: string }) {
  let when = r.due_at;
  try { when = new Date(r.due_at).toLocaleString(t.ar ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB", { timeZone: r.tz || "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" }); } catch { /* keep ISO */ }
  const link = `${APP_URL}/${t.ar ? "ar" : "en"}/app`;
  const dir = t.ar ? "rtl" : "ltr";
  return `<!doctype html><html dir="${dir}" lang="${t.ar ? "ar" : "en"}"><body style="margin:0;background:#F7F5EF;font-family:Tahoma,Arial,sans-serif;color:#26332F">
<div style="max-width:520px;margin:0 auto;padding:28px 18px">
<div style="background:#fff;border-radius:24px;padding:28px">
<p style="margin:0 0 6px;font-size:14px;color:#6B7A73">7oba | حُوبا</p>
<h1 style="margin:0 0 14px;font-size:22px;color:#315B4B">${esc(t.head)}</h1>
<p style="margin:0 0 6px;font-size:20px;font-weight:bold">${esc(r.title)}</p>
<p style="margin:0 0 4px;font-size:14px;color:#6B7A73">${t.ar ? "من هدف" : "From goal"}: ${esc(r.goal_title)}</p>
<p style="margin:0 0 22px;font-size:14px;color:#6B7A73">${esc(when)}</p>
<a href="${link}" style="display:inline-block;background:#315B4B;color:#fff;text-decoration:none;padding:13px 28px;border-radius:999px;font-size:16px">${t.ar ? "افتح خطوتك" : "Open your step"}</a>
</div>
<p style="margin:16px 6px 0;font-size:12px;color:#6B7A73;text-align:center">${t.ar ? "يمكنك إيقاف رسائل التذكير من قسم التنبيهات في لوحتك" : "You can turn these emails off in the Reminders section of your dashboard"}</p>
</div></body></html>`;
}

async function dispatch() {
  const v = await ensureVapid();
  const jwk = JSON.parse(v.private_jwk);
  webpush.setVapidDetails(v.subject, v.public, jwk.d);
  // Daily check-in question: enqueue what is due in each user's own time zone, then push it
  let asked = 0;
  try {
    const now = new Date().toISOString();
    await sb.rpc("checkin_enqueue", { p_now: now });
    const cc = await sb.rpc("checkin_claim", { p_now: now, p_limit: 40 });
    for (const c of (cc.data ?? []) as { id: string; user_id: string; kind: string; lang: string | null }[]) {
      const ar = c.lang !== "en";
      const { data: subs } = await sb.from("push_subscriptions").select("id,endpoint,p256dh,auth_key").eq("user_id", c.user_id);
      const payload = JSON.stringify({
        title: c.kind === "evening" ? (ar ? "مساء الخير، لنراجع يومك بهدوء" : "Good evening, let's review your day gently")
          : (ar ? "صباح الخير، ما الذي تحتاج إنجازه اليوم؟" : "Good morning, what do you need to get done today?"),
        body: c.kind === "evening" ? (ar ? "ما أنجزته يُحسب، وما بقي نرتّبه معًا" : "What you did counts, and we'll sort out the rest together")
          : (ar ? "اكتب خطتك بحرية وأنا أرتبها لك" : "Write freely and I'll organize it for you"),
        url: `/${ar ? "ar" : "en"}/app/today`, tag: `checkin:${c.id}`,
      });
      for (const sub of subs ?? []) {
        try { await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth_key } }, payload, { TTL: 3600, urgency: "normal" }); }
        catch (e) { const code = (e as { statusCode?: number }).statusCode; if (code === 404 || code === 410) await sb.from("push_subscriptions").delete().eq("id", sub.id); }
      }
      asked++;
    }
  } catch (e) { console.error("checkin failed:", (e as Error).message); }
  const claimed = await sb.rpc("push_claim", { p_now: new Date().toISOString(), p_limit: 40 });
  if (claimed.error) return { error: claimed.error.message };
  const rows = (claimed.data ?? []) as Row[];
  const smtp = SMTP_PASS ? new SMTPClient({ connection: { hostname: "smtp.gmail.com", port: 465, tls: true, auth: { username: SMTP_USER, password: SMTP_PASS } } }) : null;
  let sent = 0, failed = 0;
  try {
    for (const r of rows) {
      const t = texts(r);
      const [{ data: subs }, { data: prof }, userRes] = await Promise.all([
        sb.from("push_subscriptions").select("id,endpoint,p256dh,auth_key,platform").eq("user_id", r.user_id),
        sb.from("profiles").select("email_reminders").eq("id", r.user_id).maybeSingle(),
        sb.auth.admin.getUserById(r.user_id),
      ]);
      const wantsEmail = (prof?.email_reminders ?? true) && !!userRes.data.user?.email;
      let delivered = 0, attempted = 0;

      for (const s of subs ?? []) {
        attempted++;
        const payload = JSON.stringify({ title: t.head, body: t.body, url: `/${t.ar ? "ar" : "en"}/app`, tag: `${r.step_id}:${r.kind}`, step: r.step_id, actions: [{ action: "s60", title: t.ar ? "أجّل ساعة" : "Snooze 1h" }, { action: "s1440", title: t.ar ? "غدًا" : "Tomorrow" }] });
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth_key } }, payload, { TTL: 3600, urgency: "high" });
          delivered++;
          await sb.from("push_subscriptions").update({ last_success_at: new Date().toISOString(), failure_count: 0 }).eq("id", s.id);
          await sb.from("push_delivery_log").insert({ user_id: r.user_id, subscription_id: s.id, step_id: r.step_id, kind: r.kind, outcome: "sent", platform: s.platform });
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode ?? null;
          const gone = code === 404 || code === 410;
          if (gone) await sb.from("push_subscriptions").delete().eq("id", s.id);
          else await sb.from("push_subscriptions").update({ last_error_at: new Date().toISOString() }).eq("id", s.id);
          await sb.from("push_delivery_log").insert({ user_id: r.user_id, subscription_id: gone ? null : s.id, step_id: r.step_id, kind: r.kind, outcome: gone ? "gone" : "error", http_status: code, error_class: String((e as Error).name ?? "error").slice(0, 40), platform: s.platform });
        }
      }

      if (wantsEmail && smtp) {
        attempted++;
        try {
          await smtp.send({
            from: `7oba <${SMTP_USER}>`, to: userRes.data.user!.email!, subject: SUBJECTS[r.kind] ?? SUBJECTS.repeat,
            mimeContent: [
              { mimeType: 'text/plain; charset="utf-8"', content: b64Body(`${t.head}\n${r.title}\n${r.goal_title}\n${APP_URL}/${t.ar ? "ar" : "en"}/app`), transferEncoding: "base64" },
              { mimeType: 'text/html; charset="utf-8"', content: b64Body(emailHtml(r, t)), transferEncoding: "base64" },
            ],
          });
          delivered++;
        } catch (e) { console.error("email failed:", (e as Error).message); }
      }

      const status = delivered > 0 ? "done" : attempted === 0 || r.attempts >= 3 ? "failed" : "retry";
      await sb.rpc("push_report", { p_log_id: r.log_id, p_status: status, p_delivered: delivered });
      if (delivered > 0) sent++; else failed++;
    }
  } finally { try { await smtp?.close(); } catch { /* ignore */ } }
  return { claimed: rows.length, sent, failed, asked, email: !!smtp };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const ok = await sb.rpc("push_verify_secret", { p_secret: req.headers.get("x-cron-secret") });
  if (ok.data !== true) return json({ error: "unauthorized" }, 401);
  let action = "dispatch";
  try { action = (await req.json()).action ?? "dispatch"; } catch { /* default */ }
  try {
    if (action === "init") { const v = await ensureVapid(); return json({ ok: true, public: v.public }); }
    return json(await dispatch());
  } catch (e) { console.error(e); return json({ error: String((e as Error).message ?? e) }, 500); }
});
