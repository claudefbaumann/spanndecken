"use client";

import { ChoiceGroup, Notice, NumberField, QuantityField, Toggle, type Choice } from "@/components/ui/controls";
import { isValidShape, roomMetrics, shapePoints } from "@/lib/domain/geometry";
import { formatFrancs, formatNumber, suggestedQuantity } from "@/lib/domain/pricing";
import { unitLabels, type CatalogGroup, type CatalogItem, type QuantitySource, type Room, type Shape, type ShapeKind } from "@/lib/domain/types";
import { ShapeEditor } from "./shape-editor";

export type RoomStepProps = { room: Room; catalog: CatalogItem[]; disabled: boolean; onChange: (patch: Partial<Room>) => void };

/** Aktive Einträge, dazu der bereits gewählte, auch wenn er inzwischen deaktiviert ist. */
export function selectable(catalog: CatalogItem[], group: CatalogGroup, used: (code: string) => boolean) {
  return catalog.filter((item) => item.group === group && (item.active || used(item.code))).sort((a, b) => a.sort_order - b.sort_order);
}

const priceDetail = (item: CatalogItem, zero?: string) =>
  item.price > 0 ? `${zero ? "+ " : ""}${formatFrancs(item.price)}${item.unit === "pauschal" ? "" : ` / ${unitLabels[item.unit]}`}` : zero;

const outlines: Record<ShapeKind, string> = {
  rect: "M3 6h22v16H3z", l: "M3 6h11v8h11v8H3z", u: "M3 6h7v8h8V6h7v16H3z", free: "M4 9l9-4 12 5-3 12-14 1z",
};
const shapeChoices: Choice<ShapeKind>[] = (
  [["rect", "Rechteck"], ["l", "L-Form"], ["u", "U-Form"], ["free", "Freiform"]] as const
).map(([value, label]) => ({
  value, label,
  preview: <svg viewBox="0 0 28 28" className="size-7 shrink-0" aria-hidden="true"><path d={outlines[value]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>,
}));

/** Raumform mit ihren Seitenlängen. */
export function ShapeFields({ shape, disabled, onChange }: { shape: Shape; disabled: boolean; onChange: (shape: Shape) => void }) {
  const setShape = (patch: Partial<Shape>) => onChange({ ...shape, ...patch });
  const side = (label: string, key: "width" | "depth" | "cutWidth" | "cutDepth") => (
    <NumberField label={label} suffix="m" decimals={2} min={0.1} max={100} disabled={disabled}
      value={shape[key] / 100} onChange={(value) => value !== null && setShape({ [key]: Math.round(value * 100) })} />
  );
  return (
    <div className="space-y-6">
      <ChoiceGroup legend="Raumform" value={shape.kind} options={shapeChoices} disabled={disabled} columns="grid-cols-2"
        onChange={(kind) => setShape(kind === "free" ? { points: isValidShape(shape) ? shapePoints(shape) : [[0, 0], [500, 0], [500, 400], [0, 400]], kind } : { kind })} />
      {shape.kind === "free" ? (
        <ShapeEditor points={shape.points} onChange={(points) => setShape({ points })} disabled={disabled} />
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {side("Länge", "width")}
          {side("Breite", "depth")}
          {shape.kind !== "rect" && side("Aussparung Länge", "cutWidth")}
          {shape.kind !== "rect" && side("Aussparung Breite", "cutDepth")}
        </div>
      )}
      {shape.kind !== "free" && !isValidShape(shape) && (
        <p role="alert" className="text-sm text-danger">Die Aussparung muss kleiner als der Raum sein.</p>
      )}
    </div>
  );
}

export function RoomStep({ room, catalog, disabled, onChange }: RoomStepProps) {
  const metrics = roomMetrics(room);
  return (
    <div className="space-y-6">
      {room.estimated && (
        <Notice>
          <p>Die Masse stammen aus einem Plan oder aus Fotos. Miss den Raum nach, bevor du die Decke bestellst.</p>
          {!disabled && <button type="button" className="mt-1 min-h-8 font-medium underline underline-offset-4" onClick={() => onChange({ estimated: false })}>Masse sind nachgemessen</button>}
        </Notice>
      )}
      <ShapeFields shape={room.shape} disabled={disabled} onChange={(shape) => onChange({ shape })} />

      <dl className="grid grid-cols-3 gap-3 rounded-lg bg-brand-soft px-4 py-3">
        {[["Fläche", `${formatNumber(metrics.area)} m²`], ["Umfang", `${formatNumber(metrics.perimeter)} m`], ["Ecken", String(metrics.corners)]].map(([term, value]) => (
          <div key={term}><dt className="text-sm text-muted">{term}</dt><dd className="text-lg font-semibold">{value}</dd></div>
        ))}
      </dl>

      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField label="Raumhöhe roh" suffix="cm" min={150} max={2000} disabled={disabled} value={room.heightCm}
          onChange={(value) => value !== null && onChange({ heightCm: value })} />
        <NumberField label="Zusätzliche Ecken" suffix="Stk." min={0} max={500} disabled={disabled} value={room.extraCorners}
          hint="Rohrumfahrungen und kleine Ausklinkungen" onChange={(value) => value !== null && onChange({ extraCorners: value })} />
      </div>

      <ChoiceGroup legend="Abhängehöhe" columns="grid-cols-2" value={room.height} disabled={disabled} onChange={(height) => onChange({ height })}
        options={selectable(catalog, "height", (code) => code === room.height).map((item) => ({ value: item.code, label: item.label, detail: priceDetail(item, "ohne Zuschlag") }))} />

      <details className="group rounded-lg border border-line bg-surface px-4" open={room.areaOverride !== null || room.perimeterOverride !== null || undefined}>
        <summary className="flex min-h-11 items-center text-[0.95rem] font-medium">Gemessene Werte verwenden</summary>
        <div className="grid gap-4 pb-4 sm:grid-cols-2">
          <NumberField label="Fläche" suffix="m²" decimals={2} min={0.1} max={10000} nullable disabled={disabled} value={room.areaOverride}
            placeholder={String(metrics.areaComputed)} onChange={(areaOverride) => onChange({ areaOverride })} />
          <NumberField label="Umfang" suffix="m" decimals={2} min={0.1} max={4000} nullable disabled={disabled} value={room.perimeterOverride}
            placeholder={String(metrics.perimeterComputed)} onChange={(perimeterOverride) => onChange({ perimeterOverride })} />
          <p className="text-sm text-muted sm:col-span-2">Leer lassen, um aus der Raumform zu rechnen. Das 3D-Modell zeigt immer die Raumform.</p>
        </div>
      </details>
    </div>
  );
}

export function CeilingStep({ room, catalog, disabled, onChange }: RoomStepProps) {
  const finish = (code: string) => catalog.find((item) => item.code === code);
  const perforation = finish("perforation"), print = finish("druck");
  return (
    <div className="space-y-6">
      <ChoiceGroup legend="Oberfläche" columns="grid-cols-1 min-[420px]:grid-cols-3" value={room.surface} disabled={disabled} onChange={(surface) => onChange({ surface })}
        options={selectable(catalog, "surface", (code) => code === room.surface).map((item) => ({ value: item.code, label: item.label, detail: priceDetail(item) }))} />
      <div>
        <ChoiceGroup legend="Farbe" columns="grid-cols-2" value={room.color} disabled={disabled} onChange={(color) => onChange({ color })}
          options={selectable(catalog, "color", (code) => code === room.color).map((item) => ({
            value: item.code, label: item.label, detail: priceDetail(item, "ohne Zuschlag"),
            preview: <span aria-hidden="true" className="size-8 shrink-0 rounded-full border border-control"
              style={{ background: item.code === "wunschfarbe" ? room.customHex : item.meta.hex }} />,
          }))} />
        {room.color === "wunschfarbe" && (
          <label className="mt-3 flex items-center gap-3 text-[0.95rem]">
            <input type="color" className="h-11 w-16 rounded-lg border border-control bg-surface p-1" value={room.customHex} disabled={disabled}
              onChange={(event) => onChange({ customHex: event.target.value })} />
            Wunschfarbe wählen
          </label>
        )}
      </div>
      <div className="divide-y divide-line border-y border-line">
        {perforation && (perforation.active || room.perforation) && (
          <Toggle label={perforation.label} hint={priceDetail(perforation, "ohne Zuschlag")} checked={room.perforation} disabled={disabled}
            onChange={(value) => onChange({ perforation: value })} />
        )}
        {print && (print.active || room.print) && (
          <Toggle label={print.label} hint={priceDetail(print, "ohne Zuschlag")} checked={room.print} disabled={disabled} onChange={(value) => onChange({ print: value })} />
        )}
      </div>
    </div>
  );
}

const sourceLabels: Record<QuantitySource, string> = { area: "Fläche", perimeter: "Umfang", spots: "Anzahl Einbauspots" };

export function QuantityStep({ room, catalog, disabled, onChange, group }: RoomStepProps & { group: "light" | "extra" }) {
  const items = selectable(catalog, group, (code) => Boolean(room.quantities[code]));
  const set = (code: string, value: number) => {
    const quantities = { ...room.quantities };
    if (value > 0) quantities[code] = value;
    else delete quantities[code];
    onChange({ quantities });
  };
  return (
    <div>
      <p className="text-sm text-muted">
        {group === "light" ? "Ohne Lichtlösung lässt du alles auf 0." : "Ohne Extras lässt du alles auf 0."} Die Anordnung im 3D-Modell ist ein Vorschlag.
      </p>
      <div className="mt-3 divide-y divide-line border-y border-line">
        {items.map((item) => {
          const measured = item.unit === "m" || item.unit === "m2";
          const value = room.quantities[item.code] ?? 0;
          const suggestion = item.meta.follows ? suggestedQuantity(item.meta.follows, room, catalog) : 0;
          return (
            <div key={item.code}>
              <QuantityField label={item.label} unit={item.unit === "pauschal" ? "×" : unitLabels[item.unit]} value={value}
                step={1} decimals={measured ? 2 : 0} max={measured ? 10000 : 1000} disabled={disabled} onChange={(next) => set(item.code, next)} />
              {!disabled && suggestion > 0 && suggestion !== value && (
                <button type="button" className="-mt-2 mb-1 min-h-9 text-sm underline underline-offset-4" aria-label={`${item.label}: ${sourceLabels[item.meta.follows!]} übernehmen, ${formatNumber(suggestion)} ${unitLabels[item.unit]}`}
                  onClick={() => set(item.code, suggestion)}>{sourceLabels[item.meta.follows!]} übernehmen: {formatNumber(suggestion)} {unitLabels[item.unit]}</button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
