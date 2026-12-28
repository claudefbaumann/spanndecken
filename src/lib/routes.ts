/** Nur Pfade innerhalb der App, damit Links nicht auf fremde Seiten umleiten können. */
export function safePath(value: unknown, fallback = "/projekte"): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  try {
    const base = "http://app.invalid";
    const url = new URL(value, base);
    return url.origin === base ? url.pathname + url.search : fallback;
  } catch {
    return fallback;
  }
}
