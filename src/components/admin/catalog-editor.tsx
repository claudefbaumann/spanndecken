"use client";

import { Check, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { addCatalogItem, updateCatalogItem, type CatalogInput } from "@/actions/admin";
import { Button, Notice, parseNumber, PriceInput } from "@/components/ui/controls";
import { inputClass } from "@/components/ui/controls-class";
import { finishes, priceUnits, symbols, unitLabels, type CatalogGroup, type CatalogItem, type Finish, type PriceUnit, type SymbolKind } from "@/lib/domain/types";

const groups: { id: CatalogGroup; title: string; hint: string; extendable: boolean }[] = [
  { id: "surface", title: "Oberflächen", hint: "Grundpreis der Decke", extendable: true },
  { id: "color", title: "Farben", hint: "Zuschlag zur Oberfläche", extendable: true },
  { id: "height", title: "Abhängehöhen", hint: "Zuschlag je Höhe", extendable: true },
  { id: "finish", title: "Veredelung", hint: "Perforation und Druck", extendable: false },
  { id: "light", title: "Licht", hint: "Nach erfasster Menge", extendable: true },
  { id: "extra", title: "Extras", hint: "Nach erfasster Menge", extendable: true },
  { id: "base", title: "Grundpositionen", hint: "Rechnen in jedem Raum automatisch mit. Ansatz 0 blendet sie aus.", extendable: false },
  { id: "site", title: "Standort", hint: "Einmal pro Projekt. Ansatz 0 blendet sie aus.", extendable: false },
];
const finishLabels: Record<Finish, string> = { matt: "matt", satin: "seidenmatt", gloss: "spiegelnd" };
const symbolLabels: Record<SymbolKind, string> = {
  cove: "Lichtlinie am Rand", channel: "Lichtkanal", profile: "Lichtprofil", slot: "Schlitz", spot: "Einbauspot", "lamp-small": "Pendel klein",
  "lamp-large": "Pendel gross", detector: "Melder", vent: "Lüftungsgitter", valve: "Ventil", exit: "Fluchtwegschild", emergency: "Notlicht", other: "Neutraler Einbau",
};

export function CatalogEditor({ catalog }: { catalog: CatalogItem[] }) {
  const placeholders = catalog.filter((item) => item.placeholder).length;
  return (
    <div className="space-y-10">
      <p className="max-w-prose text-muted">Änderungen gelten sofort für alle Entwürfe. Freigegebene Offerten behalten ihre Preise. Mit den Pfeilen änderst du einen Ansatz um einen Franken.</p>
      {placeholders > 0 && <Notice>{placeholders} Einträge haben noch einen Platzhalterpreis. Trage den echten Ansatz ein und entferne das Häkchen bei «Platzhalter».</Notice>}
      {groups.map((group) => <Group key={group.id} group={group} items={catalog.filter((item) => item.group === group.id)} />)}
    </div>
  );
}

function Group({ group, items }: { group: (typeof groups)[number]; items: CatalogItem[] }) {
  const [adding, setAdding] = useState(false);
  const last = Math.max(0, ...items.filter((item) => !item.system).map((item) => item.sort_order));
  return (
    <section>
      <h2 className="text-xl font-semibold tracking-tight">{group.title}</h2>
      <p className="text-sm text-muted">{group.hint}</p>
      <ul className="mt-3 divide-y divide-line rounded-2xl bg-surface">
        {items.map((item) => <Row key={item.id} group={group.id} item={item} />)}
        {adding && (
          <Row group={group.id} onDone={() => setAdding(false)}
            item={{ label: "", unit: items[0]?.unit ?? "stk", price: 0, placeholder: false, active: true, sort_order: last + 10, meta: defaults(group.id) }} />
        )}
      </ul>
      {group.extendable && !adding && <Button variant="secondary" className="mt-3" onClick={() => setAdding(true)}><Plus size={17} aria-hidden /> Eintrag hinzufügen</Button>}
    </section>
  );
}

function defaults(group: CatalogGroup): CatalogInput["meta"] {
  if (group === "surface") return { finish: "matt" };
  if (group === "color") return { hex: "#cccccc" };
  if (group === "height") return { mm: 50 };
  return group === "light" ? { symbol: "spot" } : {};
}

type Draft = Omit<CatalogInput, "price" | "sort_order"> & { price: string; sort_order: string };
const toDraft = ({ label, unit, price, placeholder, active, sort_order, meta }: CatalogInput): Draft => ({ label, unit, price: String(price), placeholder, active, sort_order: String(sort_order), meta });

function Row({ group, item, onDone }: { group: CatalogGroup; item: CatalogInput & { id?: string }; onDone?: () => void }) {
  const [draft, setDraft] = useState(() => toDraft(item));
  const [saved, setSaved] = useState(() => JSON.stringify(toDraft(item)));
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const [pending, start] = useTransition();
  const dirty = !item.id || JSON.stringify(draft) !== saved;
  const set = (patch: Partial<Draft>) => { setDraft((d) => ({ ...d, ...patch })); setMessage(undefined); };
  const setMeta = (patch: CatalogInput["meta"]) => set({ meta: { ...draft.meta, ...patch } });
  const name = item.label || "neuer Eintrag";

  const save = () => start(async () => {
    const price = parseNumber(draft.price), order = parseNumber(draft.sort_order);
    if (price === null) return setMessage({ ok: false, text: "Gültigen Ansatz angeben" });
    if (order === null || !Number.isInteger(order)) return setMessage({ ok: false, text: "Reihenfolge als ganze Zahl angeben" });
    const input = { ...draft, price, sort_order: order };
    const result = item.id ? await updateCatalogItem(item.id, input) : await addCatalogItem(group, input);
    if (!result.ok) return setMessage({ ok: false, text: result.error });
    setSaved(JSON.stringify(draft));
    setMessage({ ok: true, text: "Gespeichert" });
    onDone?.();
  });

  const small = "mb-1 block text-sm text-muted";
  return (
    <li className={`px-4 py-4 ${draft.active ? "" : "bg-paper/70"}`}>
      <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => { event.preventDefault(); save(); }} aria-label={name}>
        <label className="min-w-52 flex-1"><span className={small}>Bezeichnung</span><input className={inputClass} value={draft.label} maxLength={120} required onChange={(e) => set({ label: e.target.value })} /></label>
        <div><span className={small} aria-hidden="true">Ansatz CHF</span><PriceInput label={`Ansatz ${name}`} value={draft.price} onChange={(price) => set({ price })} /></div>
        <label className="w-28"><span className={small}>pro</span>
          <select className={inputClass} value={draft.unit} onChange={(e) => set({ unit: e.target.value as PriceUnit })}>{priceUnits.map((unit) => <option key={unit} value={unit}>{unitLabels[unit]}</option>)}</select>
        </label>
        {draft.meta.hex !== undefined && <label className="w-16"><span className={small}>Farbton</span><input type="color" className="h-11 w-full rounded-lg border border-control bg-surface p-1" value={draft.meta.hex} onChange={(e) => setMeta({ hex: e.target.value })} /></label>}
        {draft.meta.mm !== undefined && <label className="w-24"><span className={small}>Höhe mm</span><input type="number" min={0} max={3000} className={inputClass} value={draft.meta.mm} onChange={(e) => setMeta({ mm: Number(e.target.value) })} /></label>}
        {draft.meta.finish !== undefined && (
          <label className="w-36"><span className={small}>Im 3D-Modell</span>
            <select className={inputClass} value={draft.meta.finish} onChange={(e) => setMeta({ finish: e.target.value as Finish })}>{finishes.map((f) => <option key={f} value={f}>{finishLabels[f]}</option>)}</select>
          </label>
        )}
        {(group === "light" || group === "extra") && (
          <label className="w-44"><span className={small}>Im 3D-Modell</span>
            <select className={inputClass} value={draft.meta.symbol ?? ""} onChange={(e) => setMeta({ symbol: (e.target.value || undefined) as SymbolKind | undefined })}>
              <option value="">nicht sichtbar</option>
              {symbols.map((s) => <option key={s} value={s}>{symbolLabels[s]}</option>)}
            </select>
          </label>
        )}
        <label className="w-20"><span className={small}>Folge</span><input className={inputClass} inputMode="numeric" value={draft.sort_order} onChange={(e) => set({ sort_order: e.target.value })} /></label>
        <div className="flex gap-4">
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-5 accent-brand" checked={draft.active} onChange={(e) => set({ active: e.target.checked })} />Aktiv</label>
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-5 accent-brand" checked={draft.placeholder} onChange={(e) => set({ placeholder: e.target.checked })} />Platzhalter</label>
        </div>
        <Button type="submit" variant={dirty ? "primary" : "secondary"} disabled={!dirty || pending} aria-label={`${name} speichern`}>Speichern</Button>
        {!item.id && <Button variant="ghost" onClick={onDone}>Abbrechen</Button>}
      </form>
      {message && <p role={message.ok ? "status" : "alert"} className={`mt-2 flex items-center gap-1 text-sm ${message.ok ? "text-brand" : "text-danger"}`}>{message.ok && <Check size={16} aria-hidden />}{message.text}</p>}
    </li>
  );
}
