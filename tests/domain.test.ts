import { describe, expect, it } from "vitest";
import {
  acrossCeiling, alongWalls, contains, distance, distribute, isValidPolygon, isValidShape, roomMetrics, shapePoints, type Point,
} from "@/lib/domain/geometry";
import { calculate, withOverrides } from "@/lib/domain/pricing";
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
    expect(result.vat).toBe(result.total - result.net);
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

  it("kennzeichnet nur verwendete Platzhalter", () => {
    const b = basis();
    b.catalog.find((i) => i.code === "spot")!.placeholder = true;
    const c = config();
    expect(calculate(c, b).usesPlaceholders).toBe(false);
    c.rooms[0].quantities = { spot: 1 };
    expect(calculate(c, b).usesPlaceholders).toBe(true);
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
