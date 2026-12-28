import { z } from "zod";
import { isValidShape } from "./geometry";
import { shapeKinds, shapeSchema, type CatalogItem, type Room, type Shape } from "./types";

export const maxPhotos = 8;
export const maxReferences = 3;

/** Pläne, welche die KI lesen kann. HEIC gehört nicht dazu. */
export const planTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

const references = z.array(z.strictObject({
  label: z.string().trim().min(1).max(120),
  lengthCm: z.number().min(1).max(10_000),
})).max(maxReferences);

export const measurementRequestSchema = z.discriminatedUnion("source", [
  z.strictObject({ source: z.literal("photos"), roomId: z.uuid(), references: references.min(1), consent: z.literal(true) }),
  // Auf einem bemassten Plan stehen die Masse schon, darum ist ein Referenzmass hier freiwillig.
  z.strictObject({ source: z.literal("plan"), fileId: z.uuid(), roomName: z.string().trim().max(120), references, consent: z.literal(true) }),
]);
export type MeasurementRequest = z.infer<typeof measurementRequestSchema>;
export type Reference = z.infer<typeof references>[number];

/** Antwort der KI. Wertebereiche prüft erst toProposal, damit ein Ausreisser nicht die ganze Antwort verwirft. */
export const estimateSchema = z.object({
  usable: z.boolean().describe("false, wenn sich der Raum aus diesen Unterlagen nicht sinnvoll bestimmen lässt"),
  problem: z.string().nullable().describe("Falls usable false ist: Grund in ein bis zwei Sätzen"),
  shape: z.enum(shapeKinds),
  width_cm: z.number().nullable().describe("Länge des umschliessenden Rechtecks"),
  depth_cm: z.number().nullable().describe("Breite des umschliessenden Rechtecks"),
  cut_width_cm: z.number().nullable().describe("Nur l und u: Aussparung entlang width"),
  cut_depth_cm: z.number().nullable().describe("Nur l und u: Aussparung entlang depth"),
  points_cm: z.array(z.object({ x: z.number(), y: z.number() })).describe("Nur free: Ecken der Reihe nach, sonst leer"),
  height_cm: z.number().nullable().describe("Raumhöhe vom Boden bis zur heutigen Decke, null wenn nicht erkennbar"),
  uncertainty_percent: z.number().describe("Ehrliche Unsicherheit der Seitenlängen, zum Beispiel 10 für plus/minus 10 Prozent"),
  reasoning: z.string().describe("Zwei bis vier kurze Sätze: Woran die Masse abgelesen wurden"),
  lamps: z.array(z.object({ code: z.string(), count: z.number() })).describe("Vorhandene Leuchten an der Decke, jede nur einmal gezählt"),
  tips: z.array(z.string()).describe("Höchstens drei Aufnahmen, Unterlagen oder Masse, welche das Ergebnis verbessern würden"),
});
export type Estimate = z.infer<typeof estimateSchema>;

export type Proposal = {
  shape: Shape;
  heightCm: number | null;
  uncertaintyPercent: number;
  reasoning: string;
  lamps: Record<string, number>;
  tips: string[];
};
export type MeasurementResult = { usable: true; proposal: Proposal } | { usable: false; problem: string; tips: string[] };

/** Leuchten, die sich auf Fotos und Plänen zählen lassen. */
export const countableLamps = (catalog: CatalogItem[]) =>
  catalog.filter((item) => item.group === "light" && item.unit === "stk" && item.active);

const text = (value: string, max: number) => value.trim().slice(0, max);

export function toProposal(estimate: Estimate, catalog: CatalogItem[]): MeasurementResult {
  const tips = estimate.tips.slice(0, 3).map((tip) => text(tip, 300)).filter(Boolean);
  const fail = (problem: string): MeasurementResult => ({ usable: false, problem, tips });
  if (!estimate.usable) return fail(text(estimate.problem ?? "", 500) || "Aus diesen Unterlagen lassen sich die Masse nicht bestimmen.");

  const cm = (value: number | null, fallback: number) => Math.round(value ?? fallback);
  const free = estimate.shape === "free";
  const shape = shapeSchema.safeParse({
    kind: estimate.shape,
    width: free ? 500 : cm(estimate.width_cm, 0),
    depth: free ? 400 : cm(estimate.depth_cm, 0),
    cutWidth: cm(estimate.shape === "l" || estimate.shape === "u" ? estimate.cut_width_cm : null, 200),
    cutDepth: cm(estimate.shape === "l" || estimate.shape === "u" ? estimate.cut_depth_cm : null, 150),
    points: free ? estimate.points_cm.map(({ x, y }) => [Math.round(x), Math.round(y)]) : [],
  });
  if (!shape.success || !isValidShape(shape.data)) return fail("Die Schätzung ergab keine brauchbare Raumform.");

  const codes = new Set(countableLamps(catalog).map((item) => item.code));
  const lamps: Record<string, number> = {};
  for (const { code, count } of estimate.lamps) {
    if (codes.has(code) && count >= 1) lamps[code] = Math.min(200, Math.round(count));
  }
  const height = estimate.height_cm === null ? null : Math.round(estimate.height_cm);
  return {
    usable: true,
    proposal: {
      shape: shape.data,
      heightCm: height !== null && height >= 150 && height <= 2_000 ? height : null,
      uncertaintyPercent: Math.min(100, Math.max(1, Math.round(Math.abs(estimate.uncertainty_percent)))),
      reasoning: text(estimate.reasoning, 1_000),
      lamps,
      tips,
    },
  };
}

/** Änderungen am Raum, sobald die Person den Vorschlag übernimmt. Frühere Messwerte passen dann nicht mehr. */
export function applyProposal(room: Room, { shape, heightCm, lamps }: Proposal): Partial<Room> {
  const quantities = { ...room.quantities };
  for (const [code, count] of Object.entries(lamps)) {
    if (count > 0) quantities[code] = count;
    else delete quantities[code];
  }
  return { shape, heightCm: heightCm ?? room.heightCm, quantities, areaOverride: null, perimeterOverride: null, estimated: true };
}
