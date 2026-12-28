import { roomMetrics, type Metrics } from "./geometry";
import type { CatalogItem, PriceBasis, PriceOverrides, PriceUnit, ProjectConfig, Room } from "./types";

export type PriceLine = {
  code: string;
  label: string;
  quantity: number;
  unit: PriceUnit;
  price: number;
  /** Betrag in Rappen */
  amount: number;
  placeholder: boolean;
};
export type PriceSection = { id: string; title: string; metrics?: Metrics; lines: PriceLine[]; subtotal: number };
export type Calculation = {
  sections: PriceSection[];
  /** alle Beträge in Rappen */
  net: number;
  vatRate: number;
  vat: number;
  total: number;
  usesPlaceholders: boolean;
};

const rappen = (francs: number) => Math.round(francs * 100);
const to5Rappen = (amount: number) => Math.round(amount / 5) * 5;

function makeLine(item: CatalogItem, quantity: number, label = item.label): PriceLine | null {
  const amount = Math.round(quantity * rappen(item.price));
  if (amount === 0) return null;
  return { code: item.code, label, quantity, unit: item.unit, price: item.price, amount, placeholder: item.placeholder };
}

/** Menge eines Ansatzes, die sich aus der Einheit ergibt. */
function measured(unit: PriceUnit, area: number, perimeter: number, pieces = 1): number {
  if (unit === "m2") return area;
  if (unit === "m") return perimeter;
  if (unit === "stk") return pieces;
  return 1;
}

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const present = (line: PriceLine | null): line is PriceLine => line !== null;
const sum = (lines: PriceLine[]) => lines.reduce((total, line) => total + line.amount, 0);

/** Rechnet wie die Datenbank bei der Freigabe: Ein angepasster Ansatz gilt nicht mehr als Platzhalter. */
export function withOverrides(basis: PriceBasis, overrides: PriceOverrides): PriceBasis {
  return {
    ...basis,
    catalog: basis.catalog.map((item) => (Object.hasOwn(overrides, item.code) ? { ...item, price: overrides[item.code], placeholder: false } : item)),
  };
}

export function calculate(config: ProjectConfig, { catalog, settings }: PriceBasis): Calculation {
  const byCode = new Map(catalog.map((item) => [item.code, item]));

  const priceRoom = (room: Room): PriceSection => {
    const metrics = roomMetrics(room);
    const add = (code: string, group: CatalogItem["group"], prefix = "", pieces = 1) => {
      const item = byCode.get(code);
      if (!item || item.group !== group) return null;
      return makeLine(item, measured(item.unit, metrics.area, metrics.perimeter, pieces), prefix + item.label);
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
      ...catalog
        .filter((item) => item.group === "light" || item.group === "extra")
        .map((item) => (room.quantities[item.code] ? makeLine(item, room.quantities[item.code]) : null)),
    ].filter(present);
    return { id: room.id, title: room.name, metrics, lines, subtotal: sum(lines) };
  };

  const rooms = config.rooms.map(priceRoom);
  const area = round2(rooms.reduce((total, room) => total + room.metrics!.area, 0));
  const perimeter = round2(rooms.reduce((total, room) => total + room.metrics!.perimeter, 0));
  const site = (code: string, pieces = 1) => {
    const item = byCode.get(code);
    return item?.group === "site" ? makeLine(item, measured(item.unit, area, perimeter, pieces)) : null;
  };
  const siteLines = [
    site("anfahrt"),
    config.site.floor !== 0 ? site("stockwerk", Math.abs(config.site.floor)) : null,
    config.site.parking === false ? site("parken") : null,
  ].filter(present);

  const beforeMinimum = rooms.reduce((total, room) => total + room.subtotal, 0) + sum(siteLines);
  const missing = rappen(settings.minimum_amount) - beforeMinimum;
  if (missing > 0) {
    siteLines.push({
      code: "mindestbetrag", label: "Differenz zum Mindestbetrag", quantity: 1, unit: "pauschal",
      price: missing / 100, amount: missing, placeholder: false,
    });
  }

  const sections: PriceSection[] = [...rooms];
  if (siteLines.length > 0) sections.push({ id: "site", title: "Standort und Montage", lines: siteLines, subtotal: sum(siteLines) });
  const net = beforeMinimum + Math.max(0, missing);
  const total = to5Rappen(net * (1 + settings.vat_rate / 100));
  return {
    sections, net, total,
    vatRate: settings.vat_rate,
    // Als Differenz ausgewiesen, damit die Offerte trotz 5-Rappen-Rundung aufgeht.
    vat: total - net,
    usesPlaceholders: sections.some((section) => section.lines.some((line) => line.placeholder)),
  };
}

const currency = new Intl.NumberFormat("de-CH", { style: "currency", currency: "CHF" });
const decimal = new Intl.NumberFormat("de-CH", { maximumFractionDigits: 2 });
export const formatRappen = (amount: number) => currency.format(amount / 100);
export const formatFrancs = (amount: number) => currency.format(amount);
export const formatNumber = (value: number) => decimal.format(value);
