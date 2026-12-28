import { LogoError, prepareLogo } from "@/lib/logo";
import { createClient } from "@/lib/supabase/server";

const fail = (status: number, error: string) => Response.json({ error }, { status });
const failed = "Das Logo konnte nicht gespeichert werden. Bitte versuche es nochmals.";
const maxBytes = 4 * 1024 * 1024;

async function adminClient() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.claims.sub).maybeSingle();
  return profile?.role === "admin" ? supabase : null;
}

type Client = NonNullable<Awaited<ReturnType<typeof adminClient>>>;

/** Setzt das Logo und räumt die bisherige Datei weg. */
async function save(supabase: Client, logo: { logo_path: string; logo_width: number; logo_height: number } | null) {
  const previous = await supabase.from("branding").select("logo_path").single();
  if (previous.error) return false;
  const { data, error } = await supabase.from("branding").update(logo ?? { logo_path: null, logo_width: null, logo_height: null }).eq("id", true).select("id").maybeSingle();
  if (error || !data) return false;
  if (previous.data.logo_path) await supabase.storage.from("firma").remove([previous.data.logo_path]);
  return true;
}

/** Eigene Route statt Server Action, weil deren Anfragen auf 1 MB begrenzt sind. */
export async function PUT(request: Request) {
  // Andere Websites können weder PUT noch diesen Inhaltstyp ohne Freigabe senden.
  if (request.headers.get("content-type") !== "application/octet-stream") return fail(415, "Ungültige Anfrage.");
  const supabase = await adminClient();
  if (!supabase) return fail(403, "Nur Admins können das Logo ändern. Melde dich allenfalls neu an.");
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) return fail(413, "Das Bild ist grösser als 4 MB.");
  const body = Buffer.from(await request.arrayBuffer());
  if (body.length === 0 || body.length > maxBytes) return fail(413, "Das Bild ist leer oder grösser als 4 MB.");

  let logo: Awaited<ReturnType<typeof prepareLogo>>;
  try {
    logo = await prepareLogo(body);
  } catch (error) {
    if (error instanceof LogoError) return fail(400, error.message);
    console.error("Logo nicht verarbeitet:", error instanceof Error ? error.message : "unbekannt");
    return fail(500, failed);
  }
  const path = `logo-${crypto.randomUUID()}.png`;
  const stored = await supabase.storage.from("firma").upload(path, logo.png, { contentType: "image/png", cacheControl: "31536000" });
  if (stored.error) return fail(503, failed);
  if (!(await save(supabase, { logo_path: path, logo_width: logo.width, logo_height: logo.height }))) {
    await supabase.storage.from("firma").remove([path]);
    return fail(503, failed);
  }
  return Response.json({ ok: true });
}

export async function DELETE() {
  const supabase = await adminClient();
  if (!supabase) return fail(403, "Nur Admins können das Logo ändern. Melde dich allenfalls neu an.");
  return (await save(supabase, null)) ? Response.json({ ok: true }) : fail(503, failed);
}
