export const formatDate = (iso: string, month: "2-digit" | "long" = "2-digit") =>
  new Date(iso).toLocaleDateString("de-CH", { day: "numeric", month, year: "numeric", timeZone: "Europe/Zurich" });
