import "server-only";

function required(name: "SUPABASE_URL" | "SUPABASE_PUBLISHABLE_KEY") {
  const value = process.env[name];
  if (!value) throw new Error(`Umgebungsvariable ${name} fehlt, siehe .env.example`);
  return value;
}

export const supabaseUrl = () => required("SUPABASE_URL");
export const supabaseKey = () => required("SUPABASE_PUBLISHABLE_KEY");

/** Ohne Schlüssel bleibt die Vermessung aus Plan und Fotos ausgeblendet. */
export const photoMeasurementEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

/** Adresse für Links in E-Mails. Bewusst nicht aus dem Host-Header, der ist fälschbar. */
export function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

/** Sitzungs-Cookies sind für Skripte im Browser unlesbar; die App spricht nur vom Server aus mit Supabase. */
export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: siteUrl().startsWith("https://"),
  path: "/",
};
