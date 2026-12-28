"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { siteUrl } from "@/lib/env";
import { safePath } from "@/lib/routes";
import { createClient } from "@/lib/supabase/server";

export type FormState = {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
};

const email = z.string().trim().toLowerCase().max(200).pipe(z.email("Gültige E-Mail-Adresse angeben"));
const newPassword = z.string().min(10, "Mindestens 10 Zeichen").max(72, "Höchstens 72 Zeichen");
const name = z.string().trim().min(2, "Namen angeben").max(120, "Höchstens 120 Zeichen");

const text = (form: FormData, key: string) => String(form.get(key) ?? "");

function invalid(error: z.ZodError, values: Record<string, string>): FormState {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[String(issue.path[0])] ??= issue.message;
  return { status: "error", errors, values };
}

const busy = "Zu viele Versuche. Bitte warte einen Moment und versuche es nochmals.";
const unavailable = "Das hat nicht geklappt. Bitte versuche es später nochmals.";
const callback = (next: string) => `${siteUrl()}/auth/callback?weiter=${encodeURIComponent(next)}`;

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const values = { email: text(form, "email") };
  const parsed = z.object({ email, password: z.string().min(1, "Passwort angeben") })
    .safeParse({ ...values, password: text(form, "password") });
  if (!parsed.success) return invalid(parsed.error, values);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    const message =
      error.status === 429 ? busy
      : error.code === "email_not_confirmed" ? "Bitte bestätige zuerst deine E-Mail-Adresse über den Link in deinem Posteingang."
      : error.code === "invalid_credentials" ? "E-Mail oder Passwort stimmt nicht."
      : unavailable;
    return { status: "error", message, values };
  }
  redirect(safePath(form.get("weiter")));
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const values = { name: text(form, "name"), email: text(form, "email") };
  const parsed = z.object({ name, email, password: newPassword }).safeParse({ ...values, password: text(form, "password") });
  if (!parsed.success) return invalid(parsed.error, values);

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { full_name: parsed.data.name }, emailRedirectTo: callback("/projekte") },
  });
  // Eine schon registrierte Adresse wird nicht verraten.
  if (error && error.code !== "user_already_exists") {
    if (error.code === "weak_password") {
      return { status: "error", errors: { password: "Dieses Passwort ist zu einfach. Wähle ein anderes." }, values };
    }
    return { status: "error", message: error.status === 429 ? busy : unavailable, values };
  }
  return { status: "success", message: `Wir haben dir eine E-Mail an ${parsed.data.email} geschickt. Bestätige deine Adresse über den Link darin.` };
}

export async function resendConfirmation(_: FormState, form: FormData): Promise<FormState> {
  const values = { email: text(form, "email") };
  const parsed = z.object({ email }).safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup", email: parsed.data.email, options: { emailRedirectTo: callback("/projekte") },
  });
  // Fehler meldet Supabase nur bei offenen Konten. Damit niemand Adressen erraten kann, bleibt die Antwort immer gleich.
  if (error && error.status !== 429) console.error("Bestätigungslink nicht gesendet:", error.code);
  return { status: "success", message: "Falls für diese Adresse eine Bestätigung offen ist, schicken wir dir einen neuen Link. Er gilt nur einmal. Kommt in fünf Minuten nichts an, schau im Spam-Ordner nach oder versuche es später nochmals." };
}

export async function requestPasswordReset(_: FormState, form: FormData): Promise<FormState> {
  const values = { email: text(form, "email") };
  const parsed = z.object({ email }).safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: callback("/passwort-neu") });
  if (error && error.status !== 429) console.error("Link für neues Passwort nicht gesendet:", error.code);
  return { status: "success", message: "Falls ein Konto mit dieser Adresse besteht, schicken wir dir einen Link. Kommt in fünf Minuten nichts an, schau im Spam-Ordner nach oder versuche es später nochmals." };
}

export async function setPassword(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z.object({ password: newPassword }).safeParse({ password: text(form, "password") });
  if (!parsed.success) return invalid(parsed.error, {});
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    const message =
      error.code === "same_password" ? "Das neue Passwort muss sich vom alten unterscheiden."
      : error.code === "weak_password" ? "Dieses Passwort ist zu einfach. Wähle ein anderes."
      : "Der Link ist abgelaufen. Fordere bitte einen neuen an.";
    return { status: "error", message };
  }
  await supabase.auth.signOut({ scope: "others" });
  redirect("/projekte");
}

export async function updateName(_: FormState, form: FormData): Promise<FormState> {
  const values = { name: text(form, "name") };
  const parsed = z.object({ name }).safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/anmelden");
  const { error } = await supabase.from("profiles").update({ full_name: parsed.data.name }).eq("id", data.claims.sub);
  return error ? { status: "error", message: unavailable, values } : { status: "success", message: "Gespeichert.", values };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
