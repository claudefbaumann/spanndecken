"use client";

import { useState } from "react";
import type { CatalogItem, Room } from "@/lib/domain/types";
import { Viewer } from "./scene/viewer";
import { ChoiceGroup } from "./ui/controls";

const entry = (code: string, group: CatalogItem["group"], label: string, meta: CatalogItem["meta"]): CatalogItem => ({
  id: code, code, group, label, unit: "m2", price: 0, placeholder: false, active: true, system: false, sort_order: 0, meta,
});
const catalog = [
  entry("matt", "surface", "Matt", { finish: "matt" }), entry("hochglanz", "surface", "Hochglanz", { finish: "gloss" }),
  entry("weiss", "color", "Weiss", { hex: "#f7f6f2" }), entry("nachtblau", "color", "Nachtblau", { hex: "#1f2f46" }),
  entry("h100", "height", "10 cm", { mm: 100 }), entry("spot", "light", "Spot", { symbol: "spot" }), entry("fuge", "light", "Schattenfuge", { symbol: "cove" }),
];
const base: Room = {
  id: "00000000-0000-4000-8000-000000000000", name: "Beispielraum",
  shape: { kind: "l", width: 640, depth: 480, cutWidth: 240, cutDepth: 180, points: [] },
  estimated: false, areaOverride: null, perimeterOverride: null, extraCorners: 0, heightCm: 260, height: "h100", surface: "hochglanz", color: "nachtblau",
  customHex: "#ffffff", perforation: false, print: false, quantities: { spot: 8, fuge: 22.4 },
};

/** Lebendes Beispiel auf der Startseite, ohne Konto und ohne Preise. */
export function Demo() {
  const [room, setRoom] = useState(base);
  return (
    <div className="overflow-hidden rounded-2xl bg-surface">
      <Viewer room={room} catalog={catalog} initialSpin className="h-[52dvh] min-h-80" />
      <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
        <ChoiceGroup legend="Oberfläche" columns="grid-cols-2" value={room.surface} onChange={(surface) => setRoom({ ...room, surface })}
          options={catalog.filter((i) => i.group === "surface").map((i) => ({ value: i.code, label: i.label }))} />
        <ChoiceGroup legend="Farbe" columns="grid-cols-2" value={room.color} onChange={(color) => setRoom({ ...room, color })}
          options={catalog.filter((i) => i.group === "color").map((i) => ({ value: i.code, label: i.label }))} />
      </div>
    </div>
  );
}
