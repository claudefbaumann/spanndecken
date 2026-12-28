import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) throw new Error("Browsertests laufen nur gegen die lokale Supabase-Umgebung");

export const password = "lokaler-test-123";
export const service = () => createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

export async function createPerson(role: "user" | "admin" = "user") {
  const email = `${role}-${crypto.randomUUID()}@example.test`;
  const { data, error } = await service().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Test Person" } });
  if (error) throw error;
  if (role === "admin") {
    const promoted = await service().from("profiles").update({ role }).eq("id", data.user.id);
    if (promoted.error) throw promoted.error;
  }
  return email;
}

export async function signIn(page: Page, email: string) {
  await page.goto("/anmelden");
  await page.getByLabel("E-Mail").fill(email);
  await page.getByLabel("Passwort").fill(password);
  await page.getByRole("button", { name: "Anmelden" }).click();
  await expect(page).toHaveURL(/\/projekte$/);
}

/** Bestätigungs- oder Passwortlink aus dem lokalen Posteingang (Mailpit). */
export async function mailLink(email: string) {
  let link: string | undefined;
  await expect.poll(async () => {
    const list = await (await fetch(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json();
    if (!list.messages?.length) return false;
    const mail = await (await fetch(`http://127.0.0.1:54324/api/v1/message/${list.messages[0].ID}`)).json();
    link = /href="([^"]+verify[^"]+)"/.exec(mail.HTML)?.[1].replaceAll("&amp;", "&");
    return Boolean(link);
  }).toBe(true);
  return link!;
}

export async function newProject(page: Page) {
  await page.getByRole("button", { name: "Neues Projekt" }).click();
  await expect(page).toHaveURL(/\/projekte\/[0-9a-f-]{36}$/);
  await expect(page.getByText("Gespeichert")).toBeVisible();
}

export const step = (page: Page, name: string) => page.getByRole("navigation", { name: "Schritte" }).getByRole("button", { name }).click();

export async function total(page: Page) {
  return Number((await page.getByTestId("total").innerText()).replace(/[^\d.]/g, ""));
}

/** Endbetrag aus der Tabelle der Offerte. */
export async function rowTotal(page: Page) {
  const row = page.locator("dl > div").filter({ hasText: /(Total|Betrag) inkl\. MWST/ }).last();
  return Number((await row.locator("dd").innerText()).replace(/[^\d.]/g, ""));
}

/** Text der neusten E-Mail an eine Adresse mit diesem Betreff. */
export async function mailText(email: string, subject: string) {
  let text = "";
  await expect.poll(async () => {
    const query = encodeURIComponent(`to:${email} subject:"${subject}"`);
    const list = await (await fetch(`http://127.0.0.1:54324/api/v1/search?query=${query}`)).json();
    if (!list.messages?.length) return false;
    text = (await (await fetch(`http://127.0.0.1:54324/api/v1/message/${list.messages[0].ID}`)).json()).Text;
    return true;
  }).toBe(true);
  return text;
}
