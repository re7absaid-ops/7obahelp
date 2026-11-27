import { NextResponse, type NextRequest } from "next/server";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

export async function POST(req: NextRequest, { params }: { params: { lang: string } }) {
  if (supabaseConfigured) await createClient().auth.signOut();
  return NextResponse.redirect(new URL(`/${params.lang}`, req.url), { status: 303 });
}
