import "server-only";
import { createClient } from "@supabase/supabase-js";
import nodemailer from "nodemailer";
import { mailConfig, siteUrl, supabaseUrl } from "@/lib/env";
import type { ProjectConfig } from "@/lib/domain/types";

const signature = "Spanndecke Schweiz GmbH";
/** Eine Zeile ohne Umbrüche, damit Eingaben von Benutzern keine Abschnitte vortäuschen. */
const line = (text: string) => text.replace(/\s+/g, " ").trim();

async function send(recipients: string[], subject: string, text: string) {
  const config = mailConfig();
  if (!config) throw new Error("Mailversand ist nicht eingerichtet");
  const { host, port, user, password, from } = config;
  const transport = nodemailer.createTransport({
    host, port, secure: port === 465, requireTLS: Boolean(password), auth: password ? { user, pass: password } : undefined,
    connectionTimeout: 8_000, greetingTimeout: 8_000, socketTimeout: 12_000,
  });
  // Einzeln verschickt, damit niemand die Adressen der anderen sieht.
  const results = await Promise.allSettled(recipients.map((to) => transport.sendMail({
    from: { name: signature, address: from }, to: { name: "", address: to }, subject: line(subject), text: `${text}\n\n${signature}`,
    headers: { "Auto-Submitted": "auto-generated" },
  })));
  const failures = results.filter((result) => result.status === "rejected");
  if (failures.length > 0) throw new Error(`${failures.length} von ${recipients.length} E-Mails nicht verschickt`, { cause: failures[0].reason });
}

/** Protokolliert ohne Adressen; Mailserver nennen sie gern in ihrer Antwort. */
function logFailure(what: string, error: unknown) {
  const cause = error instanceof Error && error.cause instanceof Error ? error.cause : error;
  const { code, responseCode } = (cause ?? {}) as { code?: string; responseCode?: number };
  console.error(`${what}:`, error instanceof Error ? error.message : "unbekannter Fehler", code ?? "", responseCode ?? "");
}

const serviceClient = (secret: string) => createClient(supabaseUrl(), secret, { auth: { persistSession: false, autoRefreshToken: false } });

type MailProject = { id: string; owner_id: string; title: string; config: ProjectConfig };

/** Informiert die Admins. Ein Fehler hält die Anfrage nicht auf, sie erscheint auch in der Verwaltung. */
export async function mailRequest({ id, title, config }: MailProject) {
  const settings = mailConfig();
  if (!settings) return;
  try {
    const { data, error } = await serviceClient(settings.supabaseSecret).rpc("claim_request_mail", { pid: id });
    if (error) throw new Error("Empfänger nicht verfügbar", { cause: error });
    const recipients = (data as { email: string }[]).map((row) => row.email);
    if (recipients.length === 0) return;
    const { contact, site } = config;
    await send(recipients, `Neue Offertanfrage: ${title}`, [
      "Es ist eine neue Offertanfrage eingegangen.", "",
      `Projekt: ${line(title)}`,
      `Kunde: ${line(`${contact.firstName} ${contact.lastName}`)}`,
      `Ort: ${line(`${site.zip} ${site.city}`)}`, "",
      "Prüfen und freigeben:", `${siteUrl()}/admin/anfragen/${id}`,
    ].join("\n"));
  } catch (error) {
    logFailure("Mail zur Offertanfrage", error);
  }
}

/** Informiert den Kunden über die freigegebene Offerte. Gibt zurück, ob die E-Mail verschickt ist. */
export async function mailRelease({ id, owner_id, title }: Omit<MailProject, "config">, email: string): Promise<boolean> {
  const settings = mailConfig();
  if (!settings) return false;
  try {
    await send([email], `Deine Offerte ist bereit: ${title}`, [
      "Guten Tag", "",
      `Deine Offerte für «${line(title)}» ist geprüft und bereit. Du findest sie hier:`,
      `${siteUrl()}/projekte/${id}/offerte`, "",
      "Melde dich mit deinem Konto an, um sie anzusehen, zu drucken oder als PDF zu sichern.",
    ].join("\n"));
  } catch (error) {
    logFailure("Mail zur Offerte", error);
    return false;
  }
  const { error } = await serviceClient(settings.supabaseSecret).from("mail_log").insert({ project_id: id, owner_id, kind: "freigabe" });
  if (error) console.error("Versand nicht protokolliert:", error.message);
  return true;
}
