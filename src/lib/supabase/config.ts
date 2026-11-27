// Public values (safe in the browser: access is protected by row level security).
// Environment variables override these, e.g. when you move to another Supabase project.
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://csrqiapsenepnjpzpgea.supabase.co";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_IwEfvYV_PDHXTNDX81QRQQ_yA8klWkq";
export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);
