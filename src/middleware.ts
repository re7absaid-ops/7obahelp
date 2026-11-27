import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

const LANGS = ["ar", "en"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const seg = pathname.split("/")[1];

  // Default language: Arabic
  if (!LANGS.includes(seg)) {
    const url = req.nextUrl.clone();
    url.pathname = `/ar${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }

  let res = NextResponse.next({ request: req });
  const url = SUPABASE_URL;
  const key = SUPABASE_KEY;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await supabase.auth.getUser();

  const protectedPath = pathname.split("/")[2] === "app";
  if (protectedPath && !data.user) {
    const to = req.nextUrl.clone();
    to.pathname = `/${seg}/login`;
    return NextResponse.redirect(to);
  }
  return res;
}

export const config = { matcher: ["/((?!_next|api|.*\\..*).*)"] };
