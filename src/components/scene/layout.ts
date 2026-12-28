import {
  acrossCeiling, alongWalls, bounds, distance, distribute, isValidShape, shapePoints, type Point, type Segment,
} from "@/lib/domain/geometry";
import type { CatalogItem, Finish, Room, SymbolKind } from "@/lib/domain/types";

/** Alles, was die 3D-Szene braucht, in Metern und um den Raum zentriert. */
export type SceneModel = {
  outline: Point[];
  center: Point;
  size: number;
  height: number;
  ceiling: number;
  finish: Finish;
  color: string;
  perforation: boolean;
  print: boolean;
  strips: { kind: SymbolKind; segment: Segment }[];
  fixtures: { kind: SymbolKind; at: Point }[];
};

const linear = new Set<SymbolKind>(["cove", "channel", "profile", "slot"]);
const maxFixtures = 300;

export function roomColor(room: Room, catalog: CatalogItem[]): string {
  if (room.color === "wunschfarbe") return room.customHex;
  return catalog.find((item) => item.code === room.color)?.meta.hex ?? "#f7f6f2";
}

export function buildScene(room: Room, catalog: CatalogItem[]): SceneModel | null {
  if (!isValidShape(room.shape)) return null;
  const cm = shapePoints(room.shape);
  const box = bounds(cm);
  const place = ([x, y]: Point): Point => [(x - box.minX - box.width / 2) / 100, (y - box.minY - box.depth / 2) / 100];
  const byCode = new Map(catalog.map((item) => [item.code, item]));
  const drop = byCode.get(room.height)?.meta.mm ?? 25;

  const strips: SceneModel["strips"] = [];
  const pieces: { kind: SymbolKind; order: number }[] = [];
  for (const item of catalog) {
    const quantity = room.quantities[item.code] ?? 0;
    const kind = item.meta.symbol;
    if (quantity <= 0 || !kind) continue;
    if (linear.has(kind)) {
      const length = quantity * 100;
      const segments =
        kind === "profile" ? acrossCeiling(cm, length)
        : alongWalls(cm, length, kind === "cove" ? 1.5 : kind === "channel" ? 12 : 22);
      strips.push(...segments.map((segment) => ({ kind, segment: segment.map(place) as Segment })));
    } else {
      const count = Math.min(maxFixtures, Math.round(quantity));
      // Verzahnt die Arten miteinander, damit jede über den ganzen Raum verteilt ist.
      for (let i = 0; i < count; i++) pieces.push({ kind, order: (i + 0.5) / count });
    }
  }
  pieces.sort((a, b) => a.order - b.order);
  const spots = distribute(cm, Math.min(maxFixtures, pieces.length));

  return {
    outline: cm.map(place),
    center: place(distribute(cm, 1)[0] ?? [box.minX + box.width / 2, box.minY + box.depth / 2]),
    size: Math.max(box.width, box.depth, room.heightCm) / 100,
    height: room.heightCm / 100,
    ceiling: Math.max(0.5, room.heightCm / 100 - drop / 1000),
    finish: byCode.get(room.surface)?.meta.finish ?? "matt",
    color: roomColor(room, catalog),
    perforation: room.perforation,
    print: room.print,
    strips,
    fixtures: spots.map((at, i) => ({ kind: pieces[i].kind, at: place(at) })),
  };
}

export type LightSource = { position: [number, number, number]; intensity: number };

/** Fasst alle Leuchten zu wenigen echten Lichtquellen zusammen, damit auch schwache Geräte flüssig bleiben. */
export function lightSources(model: SceneModel, limit = 6): LightSource[] {
  const all: LightSource[] = [];
  const below = model.ceiling;
  const strength: Partial<Record<SymbolKind, number>> = { spot: 2.2, "lamp-small": 2, "lamp-large": 3.5, emergency: 0.5 };
  for (const { kind, at } of model.fixtures) {
    const intensity = strength[kind];
    if (intensity) all.push({ position: [at[0], below - (kind.startsWith("lamp") ? 0.75 : 0.25), at[1]], intensity });
  }
  for (const { kind, segment: [a, b] } of model.strips) {
    if (kind === "slot") continue;
    const length = distance(a, b);
    all.push({ position: [(a[0] + b[0]) / 2, below - 0.3, (a[1] + b[1]) / 2], intensity: length * (kind === "cove" ? 0.9 : 1.4) });
  }
  if (all.length <= limit) return all;
  const total = all.reduce((sum, light) => sum + light.intensity, 0);
  return Array.from({ length: limit }, (_, i) => ({
    position: all[Math.floor(((i + 0.5) * all.length) / limit)].position,
    intensity: Math.min(14, total / limit),
  }));
}
