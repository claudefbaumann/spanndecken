"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Button } from "@/components/ui/controls";
import { bounds, distance, edges, isValidPolygon, type Point } from "@/lib/domain/geometry";
import { formatNumber } from "@/lib/domain/pricing";

const snap = (value: number) => Math.round(value / 5) * 5;

/** Freiform: Eckpunkte ziehen oder mit den Pfeiltasten verschieben, Wände mit «+» teilen. */
export function ShapeEditor({ points, onChange, disabled }: { points: Point[]; onChange: (points: Point[]) => void; disabled: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  // Während des Ziehens bleibt der Ausschnitt stehen, sonst springt der Punkt unter dem Finger weg.
  const [frozen, setFrozen] = useState<string | null>(null);
  const box = bounds(points);
  const pad = Math.max(box.width, box.depth) * 0.16 + 20;
  const viewBox = frozen ?? `${box.minX - pad} ${box.minY - pad} ${box.width + 2 * pad} ${box.depth + 2 * pad}`;
  const [, , vw, vh] = viewBox.split(" ").map(Number);
  const unit = Math.max(vw, vh * 1.4) / 100;
  const valid = isValidPolygon(points);

  const move = (index: number, to: Point) => onChange(points.map((p, i) => (i === index ? to : p)));

  function locate(event: PointerEvent): Point {
    const matrix = svg.current!.getScreenCTM()!.inverse();
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix);
    return [snap(p.x), snap(p.y)];
  }
  function onKeyDown(event: KeyboardEvent, index: number) {
    const step = event.shiftKey ? 50 : 5;
    const [x, y] = points[index];
    const next: Record<string, Point> = {
      ArrowLeft: [x - step, y], ArrowRight: [x + step, y], ArrowUp: [x, y - step], ArrowDown: [x, y + step],
    };
    if (next[event.key]) {
      event.preventDefault();
      move(index, next[event.key]);
    } else if ((event.key === "Delete" || event.key === "Backspace") && points.length > 3) {
      event.preventDefault();
      remove(index);
    }
  }
  function remove(index: number) {
    onChange(points.filter((_, i) => i !== index));
    setSelected(null);
  }
  const split = (index: number) => {
    const a = points[index], b = points[(index + 1) % points.length];
    onChange([...points.slice(0, index + 1), [snap((a[0] + b[0]) / 2), snap((a[1] + b[1]) / 2)], ...points.slice(index + 1)]);
    setSelected(index + 1);
  };

  return (
    <div>
      <svg ref={svg} viewBox={viewBox} role="group" aria-label="Grundriss" className="aspect-[1.4] w-full touch-none select-none rounded-lg border border-line bg-paper"
        onPointerMove={(event) => { if (dragging !== null) move(dragging, locate(event)); }}
        onPointerUp={() => { setDragging(null); setFrozen(null); }} onPointerCancel={() => { setDragging(null); setFrozen(null); }}>
        <polygon points={points.map((p) => p.join(",")).join(" ")} fill={valid ? "var(--color-brand-soft)" : "var(--color-danger-soft)"}
          stroke={valid ? "var(--color-brand)" : "var(--color-danger)"} strokeWidth={unit * 0.6} strokeLinejoin="round" />
        {edges(points).map(([a, b], i) => {
          const length = distance(a, b) || 1;
          const mid: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          const outward: Point = [(b[1] - a[1]) / length, -(b[0] - a[0]) / length];
          return (
            <g key={i}>
              <text x={mid[0] + outward[0] * unit * 9} y={mid[1] + outward[1] * unit * 6} fontSize={unit * 3.6} textAnchor="middle" dominantBaseline="middle" fill="var(--color-ink)">
                {formatNumber(Math.round(length) / 100)} m
              </text>
              {!disabled && points.length < 40 && length > 30 && (
                <g role="button" tabIndex={0} aria-label={`Wand ${i + 1} teilen`} className="cursor-copy" onClick={() => split(i)}
                  onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); split(i); } }}>
                  <circle cx={mid[0]} cy={mid[1]} r={unit * 3.2} fill="transparent" />
                  <circle cx={mid[0]} cy={mid[1]} r={unit * 1.7} fill="var(--color-surface)" stroke="var(--color-brand)" strokeWidth={unit * 0.35} />
                  <path d={`M${mid[0] - unit * 0.8} ${mid[1]}h${unit * 1.6}M${mid[0]} ${mid[1] - unit * 0.8}v${unit * 1.6}`} stroke="var(--color-brand)" strokeWidth={unit * 0.4} />
                </g>
              )}
            </g>
          );
        })}
        {!disabled && points.map((p, i) => (
          <g key={i} role="button" tabIndex={0} aria-label={`Ecke ${i + 1}, ${p[0]} mal ${p[1]} cm. Mit Pfeiltasten verschieben, mit Entfernen löschen.`}
            aria-pressed={selected === i} className="cursor-grab" onFocus={() => setSelected(i)} onKeyDown={(event) => onKeyDown(event, i)}
            onPointerDown={(event) => { svg.current!.setPointerCapture(event.pointerId); setSelected(i); setFrozen(viewBox); setDragging(i); }}>
            <circle cx={p[0]} cy={p[1]} r={unit * 4.5} fill="transparent" />
            <circle cx={p[0]} cy={p[1]} r={unit * 2} fill={selected === i ? "var(--color-glow)" : "var(--color-brand)"} stroke="white" strokeWidth={unit * 0.5} />
          </g>
        ))}
      </svg>
      {!disabled && (
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className={`text-sm ${valid ? "text-muted" : "text-danger"}`} role={valid ? undefined : "alert"}>
            {valid ? "Ecken ziehen, mit + eine Ecke einfügen. Raster 5 cm." : "Die Wände dürfen sich nicht kreuzen."}
          </p>
          <Button variant="secondary" className="shrink-0" disabled={selected === null || points.length <= 3} onClick={() => selected !== null && remove(selected)}>Ecke löschen</Button>
        </div>
      )}
    </div>
  );
}
