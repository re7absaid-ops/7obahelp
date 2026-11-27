"use server";
import { isLang } from "@/lib/i18n";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

export type SendResult = "ok" | "error" | "not_configured";

export async function sendSupport(fd: FormData): Promise<SendResult> {
  const lang = String(fd.get("lang") ?? "ar");
  const message = String(fd.get("message") ?? "").trim().slice(0, 2000);
  const email = String(fd.get("email") ?? "").trim().slice(0, 320) || null;
  if (!isLang(lang) || !message) return "error";
  if (!supabaseConfigured) return "not_configured";
  const { error } = await createClient().from("support_messages").insert({ message, email, lang });
  return error ? "error" : "ok";
}
