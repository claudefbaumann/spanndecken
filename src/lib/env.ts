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

/** Zugang zum Postfach für Benachrichtigungen. Ohne vollständige Angaben verschickt die App keine. */
export function mailConfig() {
  const { SMTP_HOST: host, SMTP_PORT, SMTP_USER: user, SMTP_PASSWORD: password, SUPABASE_SECRET_KEY: supabaseSecret } = process.env;
  const port = Number(SMTP_PORT || 465);
  const local = host === "127.0.0.1";
  if (!host || !user || (!password && !local) || !supabaseSecret || !Number.isInteger(port)) return null;
  return { host, port, user, password, from: user, supabaseSecret };
}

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
