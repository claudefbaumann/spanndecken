import { z } from "zod";

export const catalogGroups = ["surface", "color", "height", "finish", "light", "extra", "base", "site"] as const;
export type CatalogGroup = (typeof catalogGroups)[number];

export const priceUnits = ["m2", "m", "stk", "pauschal"] as const;
export type PriceUnit = (typeof priceUnits)[number];

/** Darstellung eines Katalogeintrags im 3D-Modell. */
export const symbols = [
  "cove", "channel", "profile", "slot",
  "spot", "lamp-small", "lamp-large",
  "detector", "vent", "valve", "exit", "emergency", "other",
] as const;
export type SymbolKind = (typeof symbols)[number];

export const finishes = ["matt", "satin", "gloss"] as const;
export type Finish = (typeof finishes)[number];

/** Woraus sich die vorgeschlagene Menge eines Eintrags ergibt. */
export const quantitySources = ["area", "perimeter", "spots"] as const;
export type QuantitySource = (typeof quantitySources)[number];

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const catalogMetaSchema = z.object({
  hex: hex.optional().catch(undefined),
  mm: z.number().min(0).max(3000).optional().catch(undefined),
  finish: z.enum(finishes).optional().catch(undefined),
  symbol: z.enum(symbols).optional().catch(undefined),
  follows: z.enum(quantitySources).optional().catch(undefined),
  /** Angaben für die Offerte: Bezeichnung statt des kurzen Namens, Produktcode und Beschreibung. */
  title: z.string().optional().catch(undefined),
  article: z.string().optional().catch(undefined),
  description: z.string().optional().catch(undefined),
});

export const catalogItemSchema = z.object({
  id: z.string(),
  code: z.string(),
  group: z.enum(catalogGroups),
  label: z.string(),
  unit: z.enum(priceUnits),
  price: z.coerce.number(),
  placeholder: z.boolean(),
  active: z.boolean(),
  system: z.boolean(),
  sort_order: z.number(),
  meta: catalogMetaSchema,
});
export type CatalogItem = z.infer<typeof catalogItemSchema>;

/** Gleich wie in der Datenbank; gilt für Offerten, die vor der Einführung dieser Texte abgelegt wurden. */
const offerIntro = "Vielen Dank für Ihre Anfrage. Gerne offerieren wir Ihnen die folgenden Arbeiten:";
const offerClosing = "Wir würden uns freuen, diesen Auftrag für Sie auszuführen. Bei Fragen sind wir gerne für Sie da.";

export const settingsSchema = z.object({
  company_name: z.string(),
  company_address: z.string(),
  company_email: z.string(),
  company_phone: z.string(),
  vat_rate: z.coerce.number(),
  minimum_amount: z.coerce.number(),
  room_height_limit_cm: z.number(),
  offer_intro: z.string().default(offerIntro),
  offer_closing: z.string().default(offerClosing),
  offer_signatory: z.string().default(""),
  company_tagline: z.string().default(""),
  vat_number: z.string().default(""),
  offer_footer: z.string().default(""),
  offer_valid_days: z.number().default(0),
});
export type Settings = z.infer<typeof settingsSchema>;

export const priceBasisSchema = z.object({ catalog: z.array(catalogItemSchema), settings: settingsSchema });
export type PriceBasis = z.infer<typeof priceBasisSchema>;

/** Ansätze, die nur für eine einzelne Offerte gelten: Code und Preis. */
export const priceOverridesSchema = z.record(z.string().max(60), z.number().min(0).max(1_000_000));
export type PriceOverrides = z.infer<typeof priceOverridesSchema>;

/** Rabatt je Position und Skonto auf das Zwischentotal, beides in Prozent. */
export const discountsSchema = z.record(z.string().max(60), z.number().min(0).max(100));
export type OfferTerms = { discounts: Record<string, number>; cashDiscount: number };
export const noTerms: OfferTerms = { discounts: {}, cashDiscount: 0 };

// Masse in cm. Obergrenze 100 m pro Seite.
const length = z.number().min(10).max(10_000);
const coordinate = z.number().min(-10_000).max(20_000);

export const shapeKinds = ["rect", "l", "u", "free"] as const;
export type ShapeKind = (typeof shapeKinds)[number];

export const shapeSchema = z.strictObject({
  kind: z.enum(shapeKinds),
  width: length,
  depth: length,
  cutWidth: length,
  cutDepth: length,
  points: z.array(z.tuple([coordinate, coordinate])).max(40),
});
export type Shape = z.infer<typeof shapeSchema>;

const code = z.string().max(60);

export const roomSchema = z.strictObject({
  id: z.uuid(),
  name: z.string().trim().min(1).max(80),
  shape: shapeSchema,
  /** Masse stammen aus Plan oder Fotos und sind noch nicht nachgemessen. */
  estimated: z.boolean().default(false),
  areaOverride: z.number().min(0.1).max(10_000).nullable(),
  perimeterOverride: z.number().min(0.1).max(4_000).nullable(),
  extraCorners: z.number().int().min(0).max(500),
  heightCm: z.number().min(150).max(2_000),
  height: code,
  surface: code,
  color: code,
  customHex: hex,
  perforation: z.boolean(),
  print: z.boolean(),
  quantities: z
    .record(code, z.number().min(0).max(10_000))
    .refine((value) => Object.keys(value).length <= 200, "Zu viele Positionen"),
});
export type Room = z.infer<typeof roomSchema>;

export const contactChannels = ["mail", "telefon", "termin"] as const;

export const projectConfigSchema = z.strictObject({
  v: z.literal(1),
  site: z.strictObject({
    street: z.string().max(120).default(""),
    zip: z.string().max(10),
    city: z.string().max(80),
    floor: z.number().int().min(-10).max(100),
    parking: z.boolean().nullable(),
    /** Anzahl Anfahrten, von Admins bei der Prüfung festgelegt. */
    trips: z.number().int().min(1).max(100).default(1),
  }),
  rooms: z.array(roomSchema).min(1).max(30),
  contact: z.strictObject({
    lastName: z.string().max(80),
    firstName: z.string().max(80),
    phone: z.string().max(40),
    email: z.string().max(200),
    note: z.string().max(2_000),
    via: z.enum(contactChannels).nullable(),
  }),
});
export type ProjectConfig = z.infer<typeof projectConfigSchema>;

export const projectStatuses = ["entwurf", "angefragt", "offeriert", "angenommen", "abgelehnt"] as const;
export type ProjectStatus = (typeof projectStatuses)[number];

export const statusLabels: Record<ProjectStatus, string> = {
  entwurf: "Entwurf",
  angefragt: "Angefragt",
  offeriert: "Offeriert",
  angenommen: "Angenommen",
  abgelehnt: "Abgelehnt",
};

export const unitLabels: Record<PriceUnit, string> = { m2: "m²", m: "m", stk: "Stk.", pauschal: "pauschal" };
