"use client";

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type Announcements, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, Check, GripVertical, Plus } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { addCatalogItem, reorderCatalog, updateCatalogItem, type CatalogInput } from "@/actions/admin";
import { Button, parseNumber, PriceInput } from "@/components/ui/controls";
import { inputClass } from "@/components/ui/controls-class";
import { finishes, priceUnits, quantitySources, symbols, unitLabels, type CatalogGroup, type CatalogItem, type Finish, type PriceUnit, type QuantitySource, type SymbolKind } from "@/lib/domain/types";

const preselected = "Der oberste aktive Eintrag ist bei neuen Räumen vorausgewählt.";
const groups: { id: CatalogGroup; title: string; hint: string; extendable: boolean }[] = [
  { id: "surface", title: "Oberflächen", hint: `Grundpreis der Decke. ${preselected}`, extendable: true },
  { id: "color", title: "Farben", hint: `Zuschlag zur Oberfläche. ${preselected}`, extendable: true },
  { id: "height", title: "Abhängehöhen", hint: `Zuschlag je Höhe. ${preselected}`, extendable: true },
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

const sourceLabels: Record<QuantitySource, string> = { area: "Fläche", perimeter: "Umfang", spots: "Anzahl Einbauspots" };

export function CatalogEditor({ catalog }: { catalog: CatalogItem[] }) {
  return (
    <div className="space-y-10">
      <p className="max-w-prose text-muted">Änderungen gelten sofort für alle Entwürfe. Freigegebene Offerten behalten ihre Preise. Mit den Pfeilen im Preisfeld änderst du einen Ansatz um einen Franken.</p>
      {groups.map((group) => <Group key={group.id} group={group} items={catalog.filter((item) => item.group === group.id)} />)}
    </div>
  );
}

function Group({ group, items }: { group: (typeof groups)[number]; items: CatalogItem[] }) {
  const [adding, setAdding] = useState(false);
  return (
    <section aria-label={group.title}>
      <h2 className="text-xl font-semibold tracking-tight">{group.title}</h2>
      <p className="text-sm text-muted">{group.hint}</p>
      {group.extendable ? <SortableItems group={group.id} items={items} /> : (
        <ul className="mt-3 divide-y divide-line rounded-2xl bg-surface">
          {items.map((item) => <li key={item.id}><Row group={group.id} item={item} /></li>)}
        </ul>
      )}
      {adding && (
        <div className="mt-3 rounded-2xl bg-surface">
          <Row group={group.id} onDone={() => setAdding(false)}
            item={{ label: "", unit: items[0]?.unit ?? "stk", price: 0, active: true, meta: defaults(group.id) }} />
        </div>
      )}
      {group.extendable && !adding && <Button variant="secondary" className="mt-3" onClick={() => setAdding(true)}><Plus size={17} aria-hidden /> Eintrag hinzufügen</Button>}
    </section>
  );
}

/** Sortieren durch Ziehen am Griff, mit den Pfeilen oder mit der Tastatur. Jede Änderung wird sofort gespeichert. */
function SortableItems({ group, items }: { group: CatalogGroup; items: CatalogItem[] }) {
  const contextId = useId();
  // Eigene Reihenfolge bis zur Antwort des Servers, danach gilt wieder dessen Stand.
  const [moved, setMoved] = useState<{ from: CatalogItem[]; ids: string[] }>();
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const [pending, start] = useTransition();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const byId = new Map(items.map((item) => [item.id, item]));
  const ids = moved?.from === items ? moved.ids : items.map((item) => item.id);
  const name = (id: string | number) => byId.get(String(id))?.label ?? "Eintrag";
  const place = (id: string | number) => `Position ${ids.indexOf(String(id)) + 1} von ${ids.length}`;

  function move(id: string, to: number) {
    const from = ids.indexOf(id);
    if (pending || from < 0 || to < 0 || to >= ids.length || from === to) return;
    const next = arrayMove(ids, from, to);
    setMoved({ from: items, ids: next });
    setMessage(undefined);
    start(async () => {
      const result = await reorderCatalog(group, next);
      if (!result.ok) setMoved(undefined);
      setMessage(result.ok ? { ok: true, text: `Reihenfolge gespeichert. ${name(id)} ist an Position ${to + 1}.` } : { ok: false, text: result.error });
    });
  }
  const announcements: Announcements = {
    onDragStart: ({ active }) => `${name(active.id)} aufgenommen, ${place(active.id)}.`,
    onDragOver: ({ active, over }) => over ? `${name(active.id)} über ${place(over.id)}.` : undefined,
    onDragEnd: ({ active, over }) => over ? `${name(active.id)} abgelegt, ${place(over.id)}.` : `${name(active.id)} zurückgelegt.`,
    onDragCancel: ({ active }) => `Verschieben abgebrochen, ${name(active.id)} bleibt an der alten Stelle.`,
  };
  return (
    <>
      <DndContext id={contextId} sensors={sensors} collisionDetection={closestCenter}
        onDragEnd={({ active, over }: DragEndEvent) => { if (over) move(String(active.id), ids.indexOf(String(over.id))); }}
        accessibility={{ announcements, screenReaderInstructions: { draggable: "Mit der Leertaste aufnehmen, mit den Pfeiltasten verschieben, mit der Leertaste ablegen, mit Escape abbrechen." } }}>
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <ul className="mt-3 divide-y divide-line rounded-2xl bg-surface">
            {ids.map((id, index) => {
              const item = byId.get(id);
              return item && <SortableRow key={id} group={group} item={item} disabled={pending} onUp={index > 0 ? () => move(id, index - 1) : undefined} onDown={index < ids.length - 1 ? () => move(id, index + 1) : undefined} />;
            })}
          </ul>
        </SortableContext>
      </DndContext>
      <p role={message && !message.ok ? "alert" : "status"} className={`text-sm ${message ? "mt-2" : ""} ${message?.ok === false ? "text-danger" : "text-muted"}`}>{message?.text}</p>
    </>
  );
}

function SortableRow({ group, item, disabled, onUp, onDown }: { group: CatalogGroup; item: CatalogItem; disabled: boolean; onUp?: () => void; onDown?: () => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id, attributes: { roleDescription: "verschiebbarer Eintrag" } });
  const arrow = "flex h-8 w-9 items-center justify-center rounded-md text-muted hover:bg-brand-soft hover:text-ink aria-disabled:pointer-events-none aria-disabled:opacity-30";
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`flex bg-surface first:rounded-t-2xl last:rounded-b-2xl ${isDragging ? "relative z-10 rounded-2xl shadow-lg ring-2 ring-gold" : ""}`}>
      <div className="flex shrink-0 flex-col items-center justify-center border-r border-line px-1 py-2">
        <button type="button" className={arrow} aria-label={`${item.label} nach oben schieben`} title="Nach oben schieben" aria-disabled={disabled || !onUp} onClick={onUp}><ArrowUp size={17} aria-hidden /></button>
        <button ref={setActivatorNodeRef} type="button" {...attributes} {...listeners} aria-label={`${item.label} verschieben`} title="Ziehen zum Sortieren"
          className="flex h-9 w-9 cursor-grab! touch-none items-center justify-center rounded-md text-muted hover:bg-brand-soft hover:text-ink active:cursor-grabbing!"><GripVertical size={20} aria-hidden /></button>
        <button type="button" className={arrow} aria-label={`${item.label} nach unten schieben`} title="Nach unten schieben" aria-disabled={disabled || !onDown} onClick={onDown}><ArrowDown size={17} aria-hidden /></button>
      </div>
      <Row group={group} item={item} className="min-w-0 flex-1" />
    </li>
  );
}

function defaults(group: CatalogGroup): CatalogInput["meta"] {
  if (group === "surface") return { finish: "matt" };
  if (group === "color") return { hex: "#cccccc" };
  if (group === "height") return { mm: 50 };
  return group === "light" ? { symbol: "spot" } : {};
}

type Draft = Omit<CatalogInput, "price"> & { price: string };
const toDraft = ({ label, unit, price, active, meta }: CatalogInput): Draft => ({ label, unit, price: String(price), active, meta });

function Row({ group, item, onDone, className = "" }: { group: CatalogGroup; item: CatalogInput & { id?: string }; onDone?: () => void; className?: string }) {
  const [draft, setDraft] = useState(() => toDraft(item));
  const [saved, setSaved] = useState(() => JSON.stringify(toDraft(item)));
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const [pending, start] = useTransition();
  const dirty = !item.id || JSON.stringify(draft) !== saved;
  const set = (patch: Partial<Draft>) => { setDraft((d) => ({ ...d, ...patch })); setMessage(undefined); };
  const setMeta = (patch: CatalogInput["meta"]) => set({ meta: { ...draft.meta, ...patch } });
  const name = item.label || "neuer Eintrag";

  const save = () => start(async () => {
    const price = parseNumber(draft.price);
    if (price === null) return setMessage({ ok: false, text: "Gültigen Ansatz angeben" });
    const input = { ...draft, price };
    const result = item.id ? await updateCatalogItem(item.id, input) : await addCatalogItem(group, input);
    if (!result.ok) return setMessage({ ok: false, text: result.error });
    setSaved(JSON.stringify(draft));
    setMessage({ ok: true, text: "Gespeichert" });
    onDone?.();
  });

  const small = "mb-1 block text-sm text-muted";
  return (
    <div className={`px-4 py-4 ${draft.active ? "" : "bg-paper/70"} ${className}`}>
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
        {(group === "light" || group === "extra") && (
          <label className="w-44"><span className={small}>Menge vorschlagen</span>
            <select className={inputClass} value={draft.meta.follows ?? ""} onChange={(e) => setMeta({ follows: (e.target.value || undefined) as QuantitySource | undefined })}>
              <option value="">kein Vorschlag</option>
              {quantitySources.map((source) => <option key={source} value={source}>{sourceLabels[source]}</option>)}
            </select>
          </label>
        )}
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-5 accent-brand" checked={draft.active} onChange={(e) => set({ active: e.target.checked })} />Aktiv</label>
        <Button type="submit" variant={dirty ? "primary" : "secondary"} disabled={!dirty || pending} aria-label={`${name} speichern`}>Speichern</Button>
        {!item.id && <Button variant="ghost" onClick={onDone}>Abbrechen</Button>}
        <details className="basis-full">
          <summary className="flex min-h-9 w-fit cursor-pointer items-center text-sm underline underline-offset-4">Text auf der Offerte{draft.meta.title || draft.meta.article || draft.meta.description ? "" : " ergänzen"}</summary>
          <div className="mt-2 grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem]">
            <label><span className={small}>Titel auf der Offerte</span><input className={inputClass} maxLength={160} placeholder={draft.label} value={draft.meta.title ?? ""} onChange={(e) => setMeta({ title: e.target.value || undefined })} /></label>
            <label><span className={small}>Produktcode</span><input className={inputClass} maxLength={40} value={draft.meta.article ?? ""} onChange={(e) => setMeta({ article: e.target.value || undefined })} /></label>
            <label className="sm:col-span-2"><span className={small}>Beschreibung, Zeilen mit «-» am Anfang werden zu Aufzählungen</span><textarea className={`${inputClass} py-2`} rows={3} maxLength={600} value={draft.meta.description ?? ""} onChange={(e) => setMeta({ description: e.target.value || undefined })} /></label>
          </div>
        </details>
      </form>
      {message && <p role={message.ok ? "status" : "alert"} className={`mt-2 flex items-center gap-1 text-sm ${message.ok ? "text-brand" : "text-danger"}`}>{message.ok && <Check size={16} aria-hidden />}{message.text}</p>}
    </div>
  );
}
