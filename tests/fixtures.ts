import type { CatalogItem, PriceBasis, ProjectConfig } from "@/lib/domain/types";
import { newConfig } from "@/lib/domain/project";

const item = (code: string, group: CatalogItem["group"], unit: CatalogItem["unit"], price: number, meta = {}): CatalogItem => ({
  id: code, code, group, label: code, unit, price, placeholder: false, active: true, system: false, sort_order: 0, meta,
});

export const basis = (overrides: Partial<PriceBasis["settings"]> = {}): PriceBasis => ({
  catalog: [
    item("matt", "surface", "m2", 100), item("weiss", "color", "m2", 0), item("rot", "color", "m2", 10),
    item("h25", "height", "m2", 0), item("randprofil", "base", "m", 10), item("ecken", "base", "stk", 5),
    item("raumhoehe", "base", "m2", 7), item("perforation", "finish", "m2", 20), item("druck", "finish", "m2", 50),
    item("spot", "light", "stk", 70.35), item("schaum", "extra", "m2", 30),
    item("anfahrt", "site", "pauschal", 100), item("stockwerk", "site", "stk", 20), item("parken", "site", "pauschal", 50),
  ],
  settings: {
    company_name: "", company_address: "", company_email: "", company_phone: "",
    vat_rate: 8.1, minimum_amount: 0, room_height_limit_cm: 300, offer_intro: "", offer_closing: "", offer_signatory: "", company_tagline: "", vat_number: "", offer_footer: "", offer_valid_days: 0, ...overrides,
  },
});

export const config = (): ProjectConfig => newConfig(basis().catalog);
