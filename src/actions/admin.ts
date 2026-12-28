"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getPriceBasis, getProject, requireAdmin } from "@/lib/data";
import { calculate, withOverrides } from "@/lib/domain/pricing";
import { catalogGroups, discountsSchema, finishes, priceOverridesSchema, priceUnits, quantitySources, symbols } from "@/lib/domain/types";
import { mailRelease } from "@/lib/mail";
import type { Result } from "./projects";

const failed = { ok: false, error: "Das hat nicht geklappt. Bitte versuche es nochmals." } as const;
const firstMessage = (error: z.ZodError) => error.issues[0]?.message ?? failed.error;

const itemInput = z.strictObject({
  label: z.string().trim().min(1, "Bezeichnung angeben").max(120),
  unit: z.enum(priceUnits),
  price: z.number("Gültigen Ansatz angeben").min(0, "Der Ansatz darf nicht negativ sein").max(1_000_000),
  active: z.boolean(),
  meta: z.strictObject({
    hex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    mm: z.number().min(0).max(3000).optional(),
    finish: z.enum(finishes).optional(),
    symbol: z.enum(symbols).optional(),
    follows: z.enum(quantitySources).optional(),
    title: z.string().trim().max(160).optional(),
    article: z.string().trim().max(40).optional(),
    description: z.string().trim().max(600).optional(),
  }),
});
export type CatalogInput = z.infer<typeof itemInput>;

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/projekte", "layout");
}

export async function updateCatalogItem(id: string, input: CatalogInput): Promise<Result> {
  const parsed = itemInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstMessage(parsed.error) };
  if (!z.uuid().safeParse(id).success) return failed;
  const { supabase } = await requireAdmin();
  const before = await supabase.from("catalog_items").select("price, unit").eq("id", id).maybeSingle();
  if (before.error || !before.data) return failed;
  // Ein geänderter Ansatz ist kein Beispielpreis mehr.
  const repriced = Number(before.data.price) !== parsed.data.price || before.data.unit !== parsed.data.unit;
  const { data, error } = await supabase.from("catalog_items")
    .update({ ...parsed.data, ...(repriced && { placeholder: false }) }).eq("id", id).select("id").maybeSingle();
  if (error || !data) return failed;
  refresh();
  return { ok: true };
}

export async function addCatalogItem(group: string, input: CatalogInput): Promise<Result> {
  const parsedGroup = z.enum(catalogGroups).exclude(["base", "site", "finish"]).safeParse(group);
  const parsed = itemInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstMessage(parsed.error) };
  if (!parsedGroup.success) return failed;
  const { supabase } = await requireAdmin();
  const code = `${parsedGroup.data}-${crypto.randomUUID().slice(0, 13)}`;
  const last = await supabase.from("catalog_items").select("sort_order").eq("group", parsedGroup.data).order("sort_order", { ascending: false }).limit(1).maybeSingle();
  if (last.error) return failed;
  const { error } = await supabase.from("catalog_items")
    .insert({ ...parsed.data, code, group: parsedGroup.data, sort_order: (last.data?.sort_order ?? 0) + 10 });
  if (error) return failed;
  refresh();
  return { ok: true };
}

/** Speichert die Reihenfolge aller Einträge einer Gruppe auf einmal. */
export async function reorderCatalog(group: string, ids: string[]): Promise<Result> {
  const parsed = z.object({ group: z.enum(catalogGroups), ids: z.array(z.uuid()).min(1).max(1000) }).safeParse({ group, ids });
  if (!parsed.success) return failed;
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("reorder_catalog", { item_group: parsed.data.group, item_ids: parsed.data.ids });
  if (error?.code === "23514") return { ok: false, error: "Der Katalog wurde inzwischen geändert. Lade die Seite neu und sortiere nochmals." };
  if (error) return failed;
  refresh();
  return { ok: true };
}

const settingsInput = z.strictObject({
  company_name: z.string().trim().max(120),
  company_address: z.string().trim().max(300),
  company_email: z.union([z.literal(""), z.email("Gültige E-Mail-Adresse angeben").max(200)]),
  company_phone: z.string().trim().max(40),
  vat_rate: z.number().min(0).max(30, "MWST-Satz zwischen 0 und 30 % angeben"),
  minimum_amount: z.number().min(0).max(1_000_000),
  room_height_limit_cm: z.number().int().min(200, "Grenzwert zwischen 200 und 1000 cm angeben").max(1000, "Grenzwert zwischen 200 und 1000 cm angeben"),
  offer_intro: z.string().trim().max(1000),
  offer_closing: z.string().trim().max(1000),
  offer_signatory: z.string().trim().max(120),
  company_tagline: z.string().trim().max(120),
  vat_number: z.string().trim().max(40),
  offer_footer: z.string().trim().max(800),
  offer_valid_days: z.number().int().min(0).max(730, "Gültigkeit zwischen 0 und 730 Tagen angeben"),
});

export async function updateSettings(input: z.input<typeof settingsInput>): Promise<Result> {
  const parsed = settingsInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstMessage(parsed.error) };
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("settings").update({ ...parsed.data, updated_at: new Date().toISOString() }).eq("id", true).select("id").maybeSingle();
  if (error || !data) return failed;
  refresh();
  return { ok: true };
}

export async function setRole(userId: string, role: "user" | "admin"): Promise<Result> {
  const parsed = z.object({ userId: z.uuid(), role: z.enum(["user", "admin"]) }).safeParse({ userId, role });
  if (!parsed.success) return failed;
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("profiles").update({ role: parsed.data.role }).eq("id", parsed.data.userId).select("id").maybeSingle();
  if (error?.code === "23514") return { ok: false, error: "Mindestens ein Admin muss bestehen bleiben." };
  if (error || !data) return failed;
  refresh();
  return { ok: true };
}

const offerInput = z.object({
  id: z.uuid(), version: z.number().int(), overrides: priceOverridesSchema, discounts: discountsSchema, cashDiscount: z.number().min(0).max(100),
});
const invalidOffer = { ok: false, error: "Mindestens ein Ansatz, Rabatt oder Skonto ist ungültig." } as const;
const outdated = { ok: false, error: "Die Anfrage wurde inzwischen geändert. Lade die Seite neu und prüfe sie nochmals." } as const;

/** Speichert Ansätze, Rabatt und Skonto, die nur für diese Offerte gelten. */
export async function saveOfferPrices(input: z.input<typeof offerInput>): Promise<Result> {
  const parsed = offerInput.safeParse(input);
  if (!parsed.success) return invalidOffer;
  const { supabase } = await requireAdmin();
  const { id, version, overrides, discounts, cashDiscount } = parsed.data;
  const { data, error } = await supabase
    .from("projects").update({ price_overrides: overrides, discounts, cash_discount: cashDiscount }).eq("id", id).eq("version", version).eq("status", "angefragt").select("id").maybeSingle();
  if (error) return failed;
  if (!data) return outdated;
  refresh();
  return { ok: true };
}

/** Gibt genau das Total frei, das die prüfende Person sieht. Die Datenbank legt die Preise in derselben Änderung ab. */
export async function releaseOffer(input: z.input<typeof offerInput> & { expectedTotal: number }): Promise<Result> {
  const parsed = offerInput.extend({ expectedTotal: z.number().int() }).safeParse(input);
  if (!parsed.success) return invalidOffer;
  const { supabase } = await requireAdmin();
  const { id, version, overrides, discounts, cashDiscount, expectedTotal } = parsed.data;
  const { project } = await getProject(id);
  if (project.version !== version || project.status !== "angefragt") return outdated;
  if (calculate(project.config, withOverrides(await getPriceBasis(), overrides), { discounts, cashDiscount }).total !== expectedTotal) {
    return { ok: false, error: "Im Katalog hat sich ein Preis geändert. Lade die Seite neu und prüfe das Total nochmals." };
  }
  const { data, error } = await supabase
    .from("projects").update({ status: "offeriert", price_overrides: overrides, discounts, cash_discount: cashDiscount }).eq("id", id).eq("version", version).select("id").maybeSingle();
  if (error) return failed;
  if (!data) return outdated;
  await notifyOwner(project); // Scheitert der Versand, zeigt es die Prüfseite und bietet ihn erneut an.
  refresh();
  return { ok: true };
}

async function notifyOwner(project: { id: string; owner_id: string; title: string }) {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("profiles").select("email").eq("id", project.owner_id).maybeSingle();
  return data?.email ? mailRelease(project, data.email) : false;
}

/** Holt die E-Mail an den Kunden nach, falls sie bei der Freigabe nicht verschickt wurde. */
export async function sendOfferMail(projectId: string): Promise<Result> {
  await requireAdmin();
  const { project } = await getProject(projectId);
  if (project.status !== "offeriert") return outdated;
  if (!(await notifyOwner(project))) return { ok: false, error: "Die E-Mail konnte nicht verschickt werden. Informiere den Kunden direkt und versuche es später nochmals." };
  refresh();
  return { ok: true };
}
