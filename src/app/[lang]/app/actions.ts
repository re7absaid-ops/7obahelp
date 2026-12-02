"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isLang } from "@/lib/i18n";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

const STATUSES = ["moving", "paused", "ready_to_restart"];
const clean = (v: FormDataEntryValue | null, max: number) => String(v ?? "").trim().slice(0, max);

async function ctx(fd: FormData) {
  const lang = String(fd.get("lang") ?? "ar");
  if (!isLang(lang) || !supabaseConfigured) throw new Error("not available");
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("unauthenticated");
  return { supabase, lang, done: () => revalidatePath(`/${lang}/app`) };
}

function dueDate(v: FormDataEntryValue | null) {
  const s = typeof v === "string" ? v.trim() : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  return Number.isNaN(Date.parse(s)) ? null : s;
}

export async function addGoal(fd: FormData) {
  const { supabase, done } = await ctx(fd);
  const title = clean(fd.get("title"), 200);
  if (!title) return;
  const note = clean(fd.get("note"), 1000) || null;
  const { error } = await supabase.from("goals").insert({ title, note, due_date: dueDate(fd.get("due_date")) });
  if (error) throw error;
  done();
}

export async function updateGoal(fd: FormData) {
  const { supabase, done } = await ctx(fd);
  const id = clean(fd.get("id"), 64);
  const title = clean(fd.get("title"), 200);
  if (!id || !title) return;
  const note = clean(fd.get("note"), 1000) || null;
  const { error } = await supabase.from("goals").update({ title, note, due_date: dueDate(fd.get("due_date")) }).eq("id", id);
  if (error) throw error;
  done();
}

export async function setGoalStatus(fd: FormData) {
  const { supabase, done } = await ctx(fd);
  const id = clean(fd.get("id"), 64);
  const status = clean(fd.get("status"), 32);
  if (!id || !STATUSES.includes(status)) return;
  const { error } = await supabase.from("goals").update({ status }).eq("id", id);
  if (error) throw error;
  done();
}

export async function deleteGoal(fd: FormData) {
  const { supabase, done } = await ctx(fd);
  const id = clean(fd.get("id"), 64);
  if (!id) return;
  const { error } = await supabase.from("goals").delete().eq("id", id);
  if (error) throw error;
  done();
}

export async function addStep(fd: FormData) {
  const { supabase, done } = await ctx(fd);
  const goal_id = clean(fd.get("goal_id"), 64);
  const title = clean(fd.get("title"), 200);
  if (!goal_id || !title) return;
  const position = Number(fd.get("position") ?? 0) || 0;
  const { error } = await supabase.from("steps").insert({ goal_id, title, position });
  if (error) throw error;
  done();
}

export async function updateStep(fd: FormData) {
  const { supabase, done } = await ctx(fd);
  const id = clean(fd.get("id"), 64);
  const title = clean(fd.get("title"), 200);
  if (!id || !title) return;
  const { error } = await supabase.from("steps").update({ title }).eq("id", id);
  if (error) throw error;
  done();
}

export async function toggleStep(fd: FormData) {
  const { supabase, done } = await ctx(fd);
  const id = clean(fd.get("id"), 64);
  if (!id) return;
  const next = fd.get("done") === "true";
  const { error } = await supabase.from("steps").update({ done: next }).eq("id", id);
  if (error) throw error;
  done();
}

export async function deleteStep(fd: FormData) {
  const { supabase, done } = await ctx(fd);
  const id = clean(fd.get("id"), 64);
  if (!id) return;
  const { error } = await supabase.from("steps").delete().eq("id", id);
  if (error) throw error;
  done();
}

const LEADS = [0, 10, 60, 1440];

export async function setStepDue(fd: FormData) {
  const { supabase, done } = await ctx(fd);
  const id = clean(fd.get("id"), 64);
  if (!id) return;
  const raw = clean(fd.get("due_at"), 40);
  const lead = Number(fd.get("remind_before_min") ?? 10);
  let due_at: string | null = null;
  if (raw) {
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return;
    due_at = d.toISOString();
  }
  const remind_before_min = LEADS.includes(lead) ? lead : 10;
  const { error } = await supabase.from("steps").update({ due_at, remind_before_min }).eq("id", id);
  if (error) throw error;
  done();
}

export async function setUsername(fd: FormData) {
  const { supabase, done } = await ctx(fd);
  const name = clean(fd.get("name"), 40);
  if (!name) return;
  const { error } = await supabase.auth.updateUser({ data: { full_name: name } });
  if (error) throw error;
  await supabase.from("profiles").update({ full_name: name }).eq("id", (await supabase.auth.getUser()).data.user!.id);
  done();
}

// Saves the browser's IANA time zone so the home summary uses the user's local day and week
export async function setTimezone(tz: string) {
  if (!supabaseConfigured) return;
  const zone = String(tz ?? "").trim();
  if (!zone || zone.length > 64 || !/^[A-Za-z][A-Za-z0-9_+\-]*(\/[A-Za-z0-9_+\-]+){0,2}$/.test(zone)) return;
  try { new Intl.DateTimeFormat("en", { timeZone: zone }); } catch { return; }
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await supabase.from("profiles").update({ timezone: zone }).eq("id", data.user.id);
}

export async function deleteAccount(fd: FormData) {
  const lang = String(fd.get("lang") ?? "ar");
  if (!isLang(lang) || !supabaseConfigured) throw new Error("not available");
  if (String(fd.get("confirm") ?? "").trim().toUpperCase() !== "DELETE") return;
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("unauthenticated");
  const { error } = await supabase.rpc("delete_my_account");
  if (error) throw error;
  await supabase.auth.signOut();
  redirect(`/${lang}?deleted=1`);
}
