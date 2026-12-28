import { NextResponse, type NextRequest } from "next/server";
import { siteUrl } from "@/lib/env";
import { safePath } from "@/lib/routes";
import { createClient } from "@/lib/supabase/server";

/** Ziel der Links in Bestätigungs- und Passwort-Mails. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const next = safePath(params.get("weiter"));
  const code = params.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(siteUrl() + next);
    // Der Link wurde in einem anderen Browser geöffnet: Die Adresse ist bestätigt, die Sitzung fehlt.
    if (next !== "/passwort-neu") return NextResponse.redirect(`${siteUrl()}/anmelden?hinweis=bestaetigt`);
  }
  const notice = next === "/passwort-neu" ? "passwortlink-ungueltig" : "link-ungueltig";
  return NextResponse.redirect(`${siteUrl()}/anmelden?hinweis=${notice}`);
}
