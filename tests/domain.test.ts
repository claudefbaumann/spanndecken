import { describe, expect, it } from "vitest";
import {
  acrossCeiling, alongWalls, contains, distance, distribute, isValidPolygon, isValidShape, roomMetrics, shapePoints, type Point,
} from "@/lib/domain/geometry";
import { calculate, suggestedQuantity, withOverrides } from "@/lib/domain/pricing";
import { findIssues } from "@/lib/domain/project";
import { projectConfigSchema, type Shape } from "@/lib/domain/types";
import { basis, config } from "./fixtures";

const shape = (kind: Shape["kind"], extra: Partial<Shape> = {}): Shape => ({
  kind, width: 500, depth: 400, cutWidth: 200, cutDepth: 150, points: [], ...extra,
});
const total = (segments: [Point, Point][]) => segments.reduce((sum, [a, b]) => sum + distance(a, b), 0);

describe("Geometrie", () => {
  it.each([
    ["rect", 20, 18, 4],
    ["l", 17, 18, 6],
    ["u", 17, 21, 8],
  ] as const)("berechnet %s", (kind, area, perimeter, corners) => {
    const room = { ...config().rooms[0], shape: shape(kind) };
    expect(roomMetrics(room)).toMatchObject({ area, perimeter, corners });
  });

  it("nimmt gemessene Werte und zusätzliche Ecken", () => {
    const room = { ...config().rooms[0], areaOverride: 21.5, perimeterOverride: 19, extraCorners: 3 };
    expect(roomMetrics(room)).toMatchObject({ area: 21.5, perimeter: 19, corners: 7, areaComputed: 20 });
  });

  it("erkennt ungültige Formen", () => {
    expect(isValidPolygon([[0, 0], [400, 300], [400, 0], [0, 300]])).toBe(false);
    expect(isValidPolygon([[0, 0], [400, 0]])).toBe(false);
    expect(isValidShape(shape("l", { cutWidth: 600 }))).toBe(false);
    expect(isValidShape(shape("u"))).toBe(true);
  });

  it.each(["rect", "l", "u"] as const)("verteilt Leuchten innerhalb von %s", (kind) => {
    const points = shapePoints(shape(kind));
    for (const count of [1, 2, 3, 5, 8, 13, 24]) {
      const placed = distribute(points, count);
      expect(placed).toHaveLength(count);
      expect(new Set(placed.map(String)).size).toBe(count);
      expect(placed.every((p) => contains(points, p))).toBe(true);
    }
  });

  it("hält die Länge von Lichtlinien ein", () => {
    const points = shapePoints(shape("l"));
    expect(total(alongWalls(points, 700, 5))).toBeCloseTo(700, 0);
    expect(total(acrossCeiling(points, 900))).toBeCloseTo(900, 0);
    expect(total(alongWalls(points, 99_999, 0))).toBeCloseTo(1800, 0);
  });
});

describe("Angepasste Ansätze", () => {
  it("gelten in allen Räumen, auch bei 0, und lassen den Katalog unberührt", () => {
    const project = config();
    project.rooms.push({ ...project.rooms[0], id: crypto.randomUUID() });
    const original = basis();
    const prices = (overrides: Record<string, number>) =>
      calculate(project, withOverrides(original, overrides)).sections.flatMap((s) => s.lines).filter((l) => l.code === "matt").map((l) => l.price);
    expect(prices({ matt: 80, unbekannt: 5 })).toEqual([80, 80]);
    expect(prices({ matt: 0 })).toEqual([]);
    expect(prices({})).toEqual([100, 100]);
  });
});

describe("Kalkulation", () => {
  it("rechnet Fläche, Umfang, Ecken und Anfahrt", () => {
    const result = calculate(config(), basis());
    // 20 m² × 100 + 18 m × 10 + 4 × 5 + 100 Anfahrt
    expect(result.net).toBe(230_000);
    expect(result.total).toBe(248_630);
    expect(result).toMatchObject({ taxable: 230_000, vat: 18_630, rounding: 0, cashDiscount: 0 });
  });

  it("verdoppelt eine Position mit der Menge", () => {
    const c = config();
    const spots = (n: number) => {
      c.rooms[0].quantities = { spot: n };
      return calculate(c, basis()).sections[0].lines.find((line) => line.code === "spot")!.amount;
    };
    expect(spots(4)).toBe(2 * spots(2));
    expect(spots(3)).toBe(21_105);
  });

  it("wendet Zuschläge nur bei Bedarf an", () => {
    const c = config();
    const codes = () => calculate(c, basis()).sections.flatMap((s) => s.lines.map((l) => l.code));
    expect(codes()).not.toContain("raumhoehe");
    expect(codes()).not.toContain("parken");
    c.rooms[0] = { ...c.rooms[0], heightCm: 301, perforation: true, print: true, color: "rot" };
    c.site = { ...c.site, floor: 3, parking: false };
    expect(codes()).toEqual(expect.arrayContaining(["raumhoehe", "parken", "stockwerk", "perforation", "druck", "rot"]));
    expect(calculate(c, basis()).sections.at(-1)!.lines.find((l) => l.code === "stockwerk")!.amount).toBe(6_000);
  });

  it("folgt der Einheit des Ansatzes", () => {
    const b = basis();
    b.catalog.find((i) => i.code === "matt")!.unit = "m";
    expect(calculate(config(), b).sections[0].lines[0]).toMatchObject({ quantity: 18, amount: 180_000 });
  });

  it("weist den Mindestbetrag aus und rundet auf 5 Rappen", () => {
    const result = calculate(config(), basis({ minimum_amount: 3333.33 }));
    expect(result.net).toBe(333_333);
    expect(result.total % 5).toBe(0);
    expect(result.sections.at(-1)!.lines.at(-1)).toMatchObject({ code: "mindestbetrag", amount: 103_333 });
    expect(result.sections.reduce((s, x) => s + x.subtotal, 0)).toBe(result.net);
  });

  it("addiert mehrere Räume, Anfahrt nur einmal", () => {
    const c = config();
    c.rooms.push({ ...c.rooms[0], id: crypto.randomUUID(), name: "Bad" });
    expect(calculate(c, basis()).net).toBe(450_000);
  });
});

describe("Rabatt, Skonto und Mengen", () => {
  it("rundet Total und Betrag auf 5 Rappen und weist die Differenz aus", () => {
    const c = config();
    c.rooms[0].quantities = { spot: 3 };
    // 2300.00 + 211.05 = 2511.05, 3 % Skonto 75.33
    const result = calculate(c, basis(), { discounts: {}, cashDiscount: 3 });
    expect(result).toMatchObject({ net: 251_105, cashDiscount: 7_533, taxable: 243_570, vat: 19_729, rounding: 1, total: 263_300 });
    expect(result.taxable + result.vat + result.rounding).toBe(result.total);
  });

  it("rundet jede Position nach Abzug des Skontos einzeln", () => {
    const c = config();
    c.rooms[0].quantities = { spot: 1 };
    c.rooms.push({ ...c.rooms[0], id: crypto.randomUUID() }, { ...c.rooms[0], id: crypto.randomUUID() });
    const b = basis({ vat_rate: 0 });
    b.catalog.find((i) => i.code === "spot")!.price = 70.38; // 69.6762 wird dreimal zu 69.70 statt 209.03 zu 209.05
    const base = 3 * 2_200 + 100;
    expect(calculate(c, b, { discounts: {}, cashDiscount: 1 }).taxable).toBe(Math.round(base * 99) + 3 * 6_970);
  });

  it("zeigt geschenkte und von Hand erfasste Positionen ohne Preis", () => {
    const c = config();
    c.rooms[0].quantities = { spot: 2, schaum: 1 };
    const b = basis();
    b.catalog.find((i) => i.code === "schaum")!.price = 0;
    const lines = calculate(c, b, { discounts: { spot: 100, matt: 25 }, cashDiscount: 0 }).sections[0].lines;
    expect(lines.find((l) => l.code === "spot")).toMatchObject({ price: 70.35, discount: 100, amount: 0 });
    expect(lines.find((l) => l.code === "schaum")).toMatchObject({ amount: 0 });
    expect(lines.find((l) => l.code === "matt")).toMatchObject({ amount: 150_000 });
    expect(lines.some((l) => l.code === "weiss")).toBe(false);
  });

  it("rechnet Anfahrten einzeln und nimmt den Text für die Offerte", () => {
    const c = config();
    c.site.trips = 2;
    const b = basis();
    b.catalog.find((i) => i.code === "anfahrt")!.meta = { title: "Anreise", article: "7", description: "- Material" };
    expect(calculate(c, b).sections.at(-1)!.lines[0]).toMatchObject({ quantity: 2, amount: 20_000, title: "Anreise", article: "7", description: "- Material" });
  });

  it("schlägt Mengen vor", () => {
    const { catalog } = basis();
    catalog.find((i) => i.code === "spot")!.meta = { symbol: "spot" };
    const room = { ...config().rooms[0], quantities: { spot: 6 } };
    expect((["area", "perimeter", "spots"] as const).map((source) => suggestedQuantity(source, room, catalog))).toEqual([20, 18, 6]);
  });
});

describe("Prüfung der Eingaben", () => {
  it("nennt fehlende Pflichtangaben", () => {
    const c = config();
    expect(findIssues(c).map((i) => i.field)).toEqual(["zip", "lastName", "phone", "email"]);
    c.site.zip = "3000";
    c.contact = { ...c.contact, lastName: "Muster", phone: "031 000 00 00", email: "a@example.ch" };
    expect(findIssues(c)).toEqual([]);
  });

  it("weist unbekannte Felder und unzulässige Werte ab", () => {
    expect(projectConfigSchema.safeParse(config()).success).toBe(true);
    expect(projectConfigSchema.safeParse({ ...config(), total: 1 }).success).toBe(false);
    const c = config();
    c.rooms[0].quantities = { spot: -1 };
    expect(projectConfigSchema.safeParse(c).success).toBe(false);
  });
});
