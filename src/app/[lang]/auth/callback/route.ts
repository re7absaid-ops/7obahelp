import { NextResponse, type NextRequest } from "next/server";
import { isLang } from "@/lib/i18n";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

// Exchanges the ?code from the default Supabase email links for a session, then moves on.
export async function GET(req: NextRequest, { params }: { params: { lang: string } }) {
  const lang = isLang(params.lang) ? params.lang : "ar";
  const code = req.nextUrl.searchParams.get("code");
  const nextParam = req.nextUrl.searchParams.get("next") || `/${lang}/app`;
  const next = nextParam.startsWith(`/${lang}/`) ? nextParam : `/${lang}/app`; // never redirect off-site
  if (supabaseConfigured && code) {
    const { error } = await createClient().auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, req.url));
  }
  return NextResponse.redirect(new URL(`/${lang}/login`, req.url));
}
