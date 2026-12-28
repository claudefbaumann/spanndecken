import { roomMetrics, type Metrics } from "./geometry";
import { noTerms, type CatalogItem, type OfferTerms, type PriceBasis, type PriceOverrides, type PriceUnit, type ProjectConfig, type QuantitySource, type Room } from "./types";

export type PriceLine = {
  code: string;
  label: string;
  quantity: number;
  unit: PriceUnit;
  price: number;
  /** Rabatt in Prozent */
  discount: number;
  /** Betrag in Rappen nach Abzug des Rabatts */
  amount: number;
  /** Bezeichnung, Produktcode und Beschreibung für die Offerte */
  title: string;
  article?: string;
  description?: string;
};
export type PriceSection = { id: string; title: string; metrics?: Metrics; lines: PriceLine[]; subtotal: number };
export type Calculation = {
  sections: PriceSection[];
  /** Alle Beträge in Rappen. Zwischentotal aller Positionen: */
  net: number;
  cashDiscountRate: number;
  cashDiscount: number;
  /** Total ohne MWST nach Skonto, je Position auf 5 Rappen gerundet */
  taxable: number;
  /** Ob Zwischentotal und Total getrennt auszuweisen sind */
  showsSubtotal: boolean;
  vatRate: number;
  vat: number;
  rounding: number;
  total: number;
};

const rappen = (francs: number) => Math.round(francs * 100);
const to5Rappen = (amount: number) => Math.round(amount / 5) * 5;

function makeLine(item: CatalogItem, quantity: number, discount: number, label = item.label): PriceLine {
  const gross = Math.round(quantity * rappen(item.price));
  const { title, article, description } = item.meta;
  return {
    code: item.code, label, quantity, unit: item.unit, price: item.price, discount, amount: gross - Math.round((gross * discount) / 100),
    title: title || label, article, description,
  };
}

/** Menge eines Ansatzes, die sich aus der Einheit ergibt. */
function measured(unit: PriceUnit, area: number, perimeter: number, pieces = 1): number {
  if (unit === "m2") return area;
  if (unit === "m") return perimeter;
  if (unit === "stk") return pieces;
  return 1;
}

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
/** Automatische Positionen ohne Ansatz fallen weg, von Hand erfasste bleiben auch gratis sichtbar. */
const priced = (line: PriceLine | null): line is PriceLine => line !== null && Math.round(line.quantity * rappen(line.price)) > 0;
const sum = (lines: PriceLine[]) => lines.reduce((total, line) => total + line.amount, 0);

/** Vorgeschlagene Menge aus Fläche, Umfang oder Anzahl Einbauspots. */
export function suggestedQuantity(source: QuantitySource, room: Room, catalog: CatalogItem[]): number {
  if (source === "spots") return catalog.reduce((total, item) => total + (item.meta.symbol === "spot" ? room.quantities[item.code] ?? 0 : 0), 0);
  return roomMetrics(room)[source];
}

/** Rechnet wie die Datenbank bei der Freigabe: Ein angepasster Ansatz gilt nicht mehr als Platzhalter. */
export function withOverrides(basis: PriceBasis, overrides: PriceOverrides): PriceBasis {
  return {
    ...basis,
    catalog: basis.catalog.map((item) => (Object.hasOwn(overrides, item.code) ? { ...item, price: overrides[item.code], placeholder: false } : item)),
  };
}

export function calculate(config: ProjectConfig, { catalog, settings }: PriceBasis, terms: OfferTerms = noTerms): Calculation {
  const discountOf = (code: string) => (Object.hasOwn(terms.discounts, code) ? terms.discounts[code] : 0);
  const byCode = new Map(catalog.map((item) => [item.code, item]));

  const priceRoom = (room: Room): PriceSection => {
    const metrics = roomMetrics(room);
    const add = (code: string, group: CatalogItem["group"], prefix = "", pieces = 1) => {
      const item = byCode.get(code);
      if (!item || item.group !== group) return null;
      return makeLine(item, measured(item.unit, metrics.area, metrics.perimeter, pieces), discountOf(code), prefix + item.label);
    };
    const lines = [
      add(room.surface, "surface", "Spanndecke "),
      add(room.color, "color", "Farbe "),
      add(room.height, "height", "Abhängehöhe "),
      room.perforation ? add("perforation", "finish") : null,
      room.print ? add("druck", "finish") : null,
      add("randprofil", "base"),
      add("ecken", "base", "", metrics.corners),
      room.heightCm > settings.room_height_limit_cm ? add("raumhoehe", "base") : null,
    ].filter(priced);
    lines.push(...catalog
      .filter((item) => (item.group === "light" || item.group === "extra") && room.quantities[item.code])
      .map((item) => makeLine(item, room.quantities[item.code], discountOf(item.code))));
    return { id: room.id, title: room.name, metrics, lines, subtotal: sum(lines) };
  };

  const rooms = config.rooms.map(priceRoom);
  const area = round2(rooms.reduce((total, room) => total + room.metrics!.area, 0));
  const perimeter = round2(rooms.reduce((total, room) => total + room.metrics!.perimeter, 0));
  const site = (code: string, pieces = 1) => {
    const item = byCode.get(code);
    return item?.group === "site" ? makeLine(item, measured(item.unit, area, perimeter, pieces), discountOf(code)) : null;
  };
  const travel = byCode.get("anfahrt");
  const siteLines = [
    travel?.group === "site" ? makeLine(travel, config.site.trips, discountOf("anfahrt")) : null,
    site("montagematerial"),
    config.site.floor !== 0 ? site("stockwerk", Math.abs(config.site.floor)) : null,
    config.site.parking === false ? site("parken") : null,
  ].filter(priced);

  const beforeMinimum = rooms.reduce((total, room) => total + room.subtotal, 0) + sum(siteLines);
  const missing = rappen(settings.minimum_amount) - beforeMinimum;
  if (missing > 0) {
    siteLines.push({
      code: "mindestbetrag", label: "Differenz zum Mindestbetrag", quantity: 1, unit: "pauschal",
      price: missing / 100, discount: 0, amount: missing, title: "Differenz zum Mindestbetrag",
    });
  }

  const sections: PriceSection[] = [...rooms];
  if (siteLines.length > 0) sections.push({ id: "site", title: "Standort und Montage", lines: siteLines, subtotal: sum(siteLines) });
  const net = beforeMinimum + Math.max(0, missing);
  const cashDiscount = Math.round((net * terms.cashDiscount) / 100);
  // Wie in den gelieferten Belegen: Jede Position wird nach Abzug des Skontos einzeln auf 5 Rappen gerundet.
  const taxable = sections.flatMap((section) => section.lines).reduce((sum, line) => sum + to5Rappen(line.amount * (1 - terms.cashDiscount / 100)), 0);
  const vat = Math.round((taxable * settings.vat_rate) / 100);
  const total = to5Rappen(taxable + vat);
  return {
    sections, net, cashDiscountRate: terms.cashDiscount, cashDiscount, taxable, vatRate: settings.vat_rate, vat, total,
    rounding: total - taxable - vat,
    showsSubtotal: cashDiscount > 0 || Math.abs(net - taxable) >= 5,
  };
}

const currency = new Intl.NumberFormat("de-CH", { style: "currency", currency: "CHF" });
const decimal = new Intl.NumberFormat("de-CH", { maximumFractionDigits: 2 });
export const formatRappen = (amount: number) => currency.format(amount / 100);
export const formatFrancs = (amount: number) => currency.format(amount);
export const formatNumber = (value: number) => decimal.format(value);
