import type { Room, Shape } from "./types";

export type Point = [number, number];
export type Segment = [Point, Point];

/** Eckpunkte des Raums in cm, im Uhrzeigersinn auf dem Bildschirm (y nach unten). */
export function shapePoints(shape: Shape): Point[] {
  const { kind, width: w, depth: d } = shape;
  if (kind === "free") return shape.points;
  const cw = Math.min(shape.cutWidth, w - 10);
  const cd = Math.min(shape.cutDepth, d - 10);
  if (kind === "l") return [[0, 0], [w - cw, 0], [w - cw, cd], [w, cd], [w, d], [0, d]];
  if (kind === "u") {
    const left = (w - cw) / 2;
    return [[0, 0], [left, 0], [left, cd], [left + cw, cd], [left + cw, 0], [w, 0], [w, d], [0, d]];
  }
  return [[0, 0], [w, 0], [w, d], [0, d]];
}

export function edges(points: Point[]): Segment[] {
  return points.map((p, i) => [p, points[(i + 1) % points.length]]);
}

export const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export function signedArea(points: Point[]): number {
  return edges(points).reduce((sum, [a, b]) => sum + a[0] * b[1] - b[0] * a[1], 0) / 2;
}

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export type Metrics = { area: number; perimeter: number; corners: number; areaComputed: number; perimeterComputed: number };

/** Fläche in m², Umfang in m, Anzahl Ecken. Gemessene Werte haben Vorrang. */
export function roomMetrics(room: Room): Metrics {
  const points = shapePoints(room.shape);
  const areaComputed = round2(Math.abs(signedArea(points)) / 10_000);
  const perimeterComputed = round2(edges(points).reduce((sum, [a, b]) => sum + distance(a, b), 0) / 100);
  return {
    areaComputed,
    perimeterComputed,
    area: room.areaOverride ?? areaComputed,
    perimeter: room.perimeterOverride ?? perimeterComputed,
    corners: points.length + room.extraCorners,
  };
}

export function bounds(points: Point[]) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  return { minX, maxX, minY, maxY, width: maxX - minX, depth: maxY - minY };
}

export function contains(points: Point[], [x, y]: Point): boolean {
  let inside = false;
  for (const [a, b] of edges(points)) {
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

export function distanceToSegment(p: Point, [a, b]: Segment): number {
  const length2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
  if (length2 === 0) return distance(p, a);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / length2));
  return distance(p, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
}

const orientation = (a: Point, b: Point, c: Point) =>
  Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));

const onSegment = (a: Point, b: Point, p: Point) =>
  Math.min(a[0], b[0]) <= p[0] && p[0] <= Math.max(a[0], b[0]) &&
  Math.min(a[1], b[1]) <= p[1] && p[1] <= Math.max(a[1], b[1]);

function intersects([a, b]: Segment, [c, d]: Segment): boolean {
  const o1 = orientation(a, b, c), o2 = orientation(a, b, d), o3 = orientation(c, d, a), o4 = orientation(c, d, b);
  if (o1 !== o2 && o3 !== o4) return true;
  return (
    (o1 === 0 && onSegment(a, b, c)) || (o2 === 0 && onSegment(a, b, d)) ||
    (o3 === 0 && onSegment(c, d, a)) || (o4 === 0 && onSegment(c, d, b))
  );
}

/** Mindestens drei Ecken, keine Überschneidung, keine Nullfläche. */
export function isValidPolygon(points: Point[]): boolean {
  if (points.length < 3 || Math.abs(signedArea(points)) < 1_000) return false;
  const all = edges(points);
  if (all.some(([a, b]) => distance(a, b) < 1)) return false;
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const adjacent = j === i + 1 || (i === 0 && j === all.length - 1);
      if (!adjacent && intersects(all[i], all[j])) return false;
    }
  }
  return true;
}

export function isValidShape(shape: Shape): boolean {
  if ((shape.kind === "l" || shape.kind === "u") && (shape.cutWidth > shape.width - 10 || shape.cutDepth > shape.depth - 10)) {
    return false;
  }
  return isValidPolygon(shapePoints(shape));
}

/** Verteilt `count` Punkte möglichst gleichmässig im Raum, mit Abstand zur Wand. */
export function distribute(points: Point[], count: number, margin = 40): Point[] {
  if (count <= 0) return [];
  const box = bounds(points);
  const walls = edges(points);
  const inner = Math.min(margin, Math.min(box.width, box.depth) / 5);

  const grid = (step: number): Point[] => {
    const nx = Math.max(1, Math.round(box.width / step));
    const ny = Math.max(1, Math.round(box.depth / step));
    const result: Point[] = [];
    for (let iy = 0; iy < ny; iy++) {
      for (let ix = 0; ix < nx; ix++) {
        const p: Point = [box.minX + ((ix + 0.5) * box.width) / nx, box.minY + ((iy + 0.5) * box.depth) / ny];
        if (contains(points, p) && walls.every((wall) => distanceToSegment(p, wall) >= inner)) result.push(p);
      }
    }
    return result;
  };

  let step = Math.max(box.width, box.depth);
  let candidates = grid(step);
  for (let i = 0; candidates.length < count && i < 80; i++) {
    step *= 0.92;
    candidates = grid(step);
  }
  if (candidates.length <= count) return candidates;
  // Gleichmässig aus dem Raster auswählen, falls es mehr Plätze als Punkte hat.
  return Array.from({ length: count }, (_, i) => candidates[Math.floor(((i + 0.5) * candidates.length) / count)]);
}

/** Strecken entlang der Wände, zusammen höchstens `length` cm, um `inset` cm nach innen versetzt. */
export function alongWalls(points: Point[], length: number, inset: number): Segment[] {
  const clockwise = signedArea(points) > 0 ? 1 : -1;
  const n = points.length;
  const line = (i: number) => {
    const [a, b] = [points[i], points[(i + 1) % n]];
    const l = distance(a, b) || 1;
    const normal: Point = [(-(b[1] - a[1]) / l) * clockwise, ((b[0] - a[0]) / l) * clockwise];
    return { p: [a[0] + normal[0] * inset, a[1] + normal[1] * inset] as Point, d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] as Point };
  };
  const corner = (i: number): Point => {
    const u = line((i - 1 + n) % n), v = line(i);
    const cross = u.d[0] * v.d[1] - u.d[1] * v.d[0];
    if (Math.abs(cross) < 1e-3) return v.p;
    const t = ((v.p[0] - u.p[0]) * v.d[1] - (v.p[1] - u.p[1]) * v.d[0]) / cross;
    return [u.p[0] + u.d[0] * t, u.p[1] + u.d[1] * t];
  };
  const result: Segment[] = [];
  let left = length;
  for (let i = 0; i < n && left > 1; i++) {
    const a = corner(i), b = corner((i + 1) % n);
    const l = distance(a, b);
    if (l < 1) continue;
    const used = Math.min(l, left);
    result.push([a, [a[0] + ((b[0] - a[0]) * used) / l, a[1] + ((b[1] - a[1]) * used) / l]]);
    left -= used;
  }
  return result;
}

/** Parallele Linien über die Decke, zusammen höchstens `length` cm. */
export function acrossCeiling(points: Point[], length: number, margin = 30): Segment[] {
  if (length <= 0) return [];
  const box = bounds(points);
  const alongX = box.width >= box.depth;
  const span = alongX ? box.depth : box.width;
  const longest = Math.max(1, (alongX ? box.width : box.depth) - 2 * margin);
  let result: Segment[] = [];
  for (let rows = Math.max(1, Math.ceil(length / longest)); rows <= 60; rows++) {
    result = [];
    let left = length;
    for (let r = 0; r < rows && left > 1; r++) {
      const c = (alongX ? box.minY : box.minX) + ((r + 0.5) * span) / rows;
      const hits: number[] = [];
      for (const [a, b] of edges(points)) {
        const [a1, a2, b1, b2] = alongX ? [a[1], a[0], b[1], b[0]] : [a[0], a[1], b[0], b[1]];
        if (a1 > c !== b1 > c) hits.push(a2 + ((c - a1) * (b2 - a2)) / (b1 - a1));
      }
      hits.sort((x, y) => x - y);
      for (let k = 0; k + 1 < hits.length && left > 1; k += 2) {
        const from = hits[k] + margin;
        const room = hits[k + 1] - margin - from;
        if (room <= 0) continue;
        const used = Math.min(room, left, length / rows + 0.01);
        const start = from + (room - used) / 2;
        result.push(alongX ? [[start, c], [start + used, c]] : [[c, start], [c, start + used]]);
        left -= used;
      }
    }
    if (left <= 1) return result;
  }
  return result;
}
