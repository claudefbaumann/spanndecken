"use client";

import { Ruler, Plus, Trash2, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Button, ChoiceGroup, NumberField, Notice, QuantityField, TextField } from "@/components/ui/controls";
import type { ProjectFile } from "@/lib/data";
import { isValidShape } from "@/lib/domain/geometry";
import { applyProposal, maxPhotos, maxReferences, planTypes, type MeasurementResult, type Proposal } from "@/lib/domain/photo";
import type { CatalogItem, Room } from "@/lib/domain/types";
import { FileSection } from "./files";
import { ShapeFields } from "./room-steps";

type Source = "plan" | "photos";
type Reference = { key: string; label: string; lengthCm: number | null };
const emptyReference = (): Reference => ({ key: crypto.randomUUID(), label: "", lengthCm: null });

/** Verkleinert das Foto und speichert es neu. Dabei fallen Angaben wie der Aufnahmeort weg. */
async function shrinkPhoto(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
  if (!bitmap) throw new Error("Dieses Bild lässt sich hier nicht öffnen. Wähle ein JPG oder PNG.");
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
  if (!blob) throw new Error("Dieses Bild konnte nicht verkleinert werden.");
  return new File([blob], `${file.name.replace(/\.[^.]*$/, "").slice(-190) || "Foto"}.jpg`, { type: "image/jpeg" });
}

export function PhotoMeasure({ projectId, room, catalog, files, onFiles, onApply }: {
  projectId: string; room: Room; catalog: CatalogItem[]; files: ProjectFile[];
  onFiles: (update: (files: ProjectFile[]) => ProjectFile[]) => void; onApply: (patch: Partial<Room>) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [source, setSource] = useState<Source>("plan");
  const [planId, setPlanId] = useState<string>();
  const [roomName, setRoomName] = useState("");
  const [references, setReferences] = useState<Reference[]>([emptyReference()]);
  const [consent, setConsent] = useState(false);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [result, setResult] = useState<MeasurementResult>();

  const photos = files.filter((file) => file.kind === "vermessung" && file.room_id === room.id);
  const plans = files.filter((file) => file.kind === "grundriss" && planTypes.includes(file.mime_type));
  const plan = plans.find((file) => file.id === planId) ?? plans.at(-1);
  const fromPlan = source === "plan";
  const complete = references.filter((r) => r.label.trim() && r.lengthCm !== null);
  const started = references.filter((r) => r.label.trim() || r.lengthCm !== null);
  const missing = [
    fromPlan ? !plan && "ein Plan als PDF, JPG oder PNG" : photos.length === 0 && "mindestens ein Foto",
    (fromPlan ? complete.length < started.length : complete.length === 0 || complete.length < references.length)
      && "das Referenzmass mit Beschreibung und Länge",
    !consent && "deine Zustimmung",
  ].filter(Boolean);
  const patchReference = (key: string, patch: Partial<Reference>) => setReferences((all) => all.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  async function measure() {
    setChecked(true);
    setError(undefined);
    if (missing.length > 0) return;
    setBusy(true);
    const common = { references: complete.map(({ label, lengthCm }) => ({ label, lengthCm })), consent };
    try {
      const response = await fetch(`/api/projekte/${projectId}/vermessung`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(fromPlan ? { source, fileId: plan?.id, roomName, ...common } : { source, roomId: room.id, ...common }),
      });
      const body = await response.json();
      if (response.ok) setResult(body);
      else setError(body.error);
    } catch {
      setError("Die Verbindung wurde unterbrochen. Versuche es nochmals.");
    }
    setBusy(false);
  }

  function apply(proposal: Proposal) {
    onApply(applyProposal(room, proposal));
    setResult(undefined);
    dialog.current?.close();
  }

  return (
    <>
      <Button variant="secondary" className="w-full" onClick={() => dialog.current?.showModal()}>
        <Ruler size={18} aria-hidden /> Masse aus Plan oder Fotos
      </Button>
      <dialog ref={dialog} aria-labelledby={titleId} className="m-auto max-h-[92dvh] w-[min(38rem,calc(100vw-1.5rem))] rounded-2xl bg-surface p-5 text-ink sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-2xl font-semibold tracking-tight">{result?.usable ? "Vorschlag prüfen" : "Masse aus Plan oder Fotos"}</h2>
          <Button variant="ghost" className="-mr-2 -mt-1 px-3" aria-label="Schliessen" onClick={() => dialog.current?.close()}><X size={20} aria-hidden /></Button>
        </div>

        {result?.usable ? (
          <Review fromPlan={fromPlan} proposal={result.proposal} catalog={catalog} onApply={apply} onDiscard={() => setResult(undefined)}
            onChange={(proposal) => setResult({ usable: true, proposal })} />
        ) : (
          <div className="space-y-6">
            <ChoiceGroup<Source> legend="Woraus liest die App die Masse?" value={source} disabled={busy} columns="grid-cols-1 sm:grid-cols-2"
              options={[{ value: "plan", label: "Plan", detail: "Bemasster Grundriss, am genausten" }, { value: "photos", label: "Fotos", detail: "Mit Referenzmass, grobe Schätzung" }]}
              onChange={(value) => { setSource(value); setResult(undefined); setError(undefined); setChecked(false); setConsent(false); }} />
            <p className="text-muted">{fromPlan
              ? "Lade den Grundriss als PDF oder als gerades, scharfes Bild hoch. Die Zahlen müssen lesbar sein."
              : "Fotografiere den Raum aus mehreren Ecken, sodass Boden, Decke und das Referenzmass sichtbar sind. Das Ergebnis ist eine Schätzung für den Richtpreis."}</p>
            {result && (
              <Notice tone="danger">
                <p>{result.problem}</p>
                <Tips tips={result.tips} />
              </Notice>
            )}
            {fromPlan ? (
              <>
                <FileSection projectId={projectId} kind="grundriss" title="Grundriss" hint="PDF, JPG oder PNG bis 10 MB" accept=".pdf,.jpg,.jpeg,.png,.webp"
                  files={files} onChange={onFiles} disabled={busy} />
                {plans.length > 1 && plan && (
                  <ChoiceGroup legend="Welcher Plan?" value={plan.id} disabled={busy} columns="grid-cols-1" onChange={setPlanId}
                    options={plans.map((file) => ({ value: file.id, label: file.name }))} />
                )}
                <TextField label="Welcher Raum?" hint="Nötig, wenn der Plan mehrere Räume zeigt. Schreib ihn so, wie er im Plan heisst." placeholder="Wohnen"
                  maxLength={120} disabled={busy} value={roomName} onChange={(event) => setRoomName(event.target.value)} />
              </>
            ) : <FileSection projectId={projectId} kind="vermessung" roomId={room.id} title="Fotos vom Raum" hint={`1 bis ${maxPhotos} Bilder`} max={maxPhotos}
              accept="image/*" prepare={shrinkPhoto} files={files} onChange={onFiles} disabled={busy} />}

            <fieldset disabled={busy} className="space-y-3">
              <legend className="mb-1.5 text-sm font-medium">Referenzmass{fromPlan && " (freiwillig)"}</legend>
              <p className="text-sm text-muted">{fromPlan
                ? "Nur nötig, wenn im Plan keine Masse stehen: etwas Eingezeichnetes, das du gemessen hast."
                : "Etwas, das auf den Fotos zu sehen ist und das du gemessen hast."}</p>
              {references.map((reference, index) => (
                <div key={reference.key} className="flex items-start gap-2">
                  <div className="grid flex-1 grid-cols-[1fr_7.5rem] gap-2">
                    <TextField label={`Was ist es?${index ? ` (${index + 1})` : ""}`} placeholder="Breite der Tür" maxLength={120} value={reference.label}
                      onChange={(event) => patchReference(reference.key, { label: event.target.value })} />
                    <NumberField label={`Mass${index ? ` (${index + 1})` : ""}`} suffix="cm" decimals={1} min={1} max={10000} nullable value={reference.lengthCm}
                      onChange={(lengthCm) => patchReference(reference.key, { lengthCm })} />
                  </div>
                  {references.length > 1 && (
                    <Button variant="ghost" className="mt-[1.65rem] px-3" aria-label={`Referenzmass ${index + 1} entfernen`}
                      onClick={() => setReferences((all) => all.filter((r) => r.key !== reference.key))}><Trash2 size={17} aria-hidden /></Button>
                  )}
                </div>
              ))}
              {references.length < maxReferences && (
                <Button variant="secondary" onClick={() => setReferences((all) => [...all, emptyReference()])}><Plus size={17} aria-hidden /> Weiteres Mass</Button>
              )}
            </fieldset>

            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-brand" checked={consent} disabled={busy} onChange={(event) => setConsent(event.target.checked)} />
              <span>
                Ich bin einverstanden, dass {fromPlan ? "dieser Plan zum Ablesen" : "diese Fotos zur Schätzung"} der Raummasse an den KI-Dienst Claude der Firma Anthropic in den USA gesendet und dort
                in der Regel bis zu 30 Tage aufbewahrt {fromPlan ? "wird. Ich darf den Plan weitergeben." : "werden. Die Fotos zeigen keine Personen und nichts Vertrauliches."}
              </span>
            </label>

            {checked && missing.length > 0 && <Notice tone="danger">Es fehlt noch: {missing.join(", ")}.</Notice>}
            {error && <Notice tone="danger">{error}</Notice>}
            {busy && <Notice>{fromPlan ? "Der Plan wird" : "Die Fotos werden"} ausgewertet. Das kann einige Minuten dauern, lass dieses Fenster solange offen.</Notice>}
            <Button className="w-full" disabled={busy} onClick={measure}>{busy ? "Wertet aus …" : fromPlan ? "Plan auswerten" : "Fotos auswerten"}</Button>
          </div>
        )}
      </dialog>
    </>
  );
}

function Tips({ tips }: { tips: string[] }) {
  if (tips.length === 0) return null;
  return (
    <>
      <p className="mt-2 font-medium">Genauer wird es so:</p>
      <ul className="mt-1 list-disc space-y-1 pl-5">{tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
    </>
  );
}

function Review({ fromPlan, proposal, catalog, onChange, onApply, onDiscard }: {
  fromPlan: boolean; proposal: Proposal; catalog: CatalogItem[]; onChange: (proposal: Proposal) => void; onApply: (proposal: Proposal) => void; onDiscard: () => void;
}) {
  const lamps = catalog.filter((item) => item.code in proposal.lamps);
  return (
    <div className="space-y-6">
      <Notice>
        <p className="font-medium">{fromPlan ? "Aus dem Plan gelesen" : "Geschätzt"}, Seitenlängen auf etwa ± {proposal.uncertaintyPercent} % genau</p>
        <p className="mt-1">{proposal.reasoning}</p>
        <Tips tips={proposal.tips} />
      </Notice>
      <ShapeFields shape={proposal.shape} disabled={false} onChange={(shape) => onChange({ ...proposal, shape })} />
      <NumberField label="Raumhöhe roh" suffix="cm" min={150} max={2000} nullable value={proposal.heightCm}
        hint={proposal.heightCm === null ? "Nicht erkennbar. Leer lassen, um die bisherige Höhe zu behalten." : undefined}
        onChange={(heightCm) => onChange({ ...proposal, heightCm })} />
      {lamps.length > 0 && (
        <div>
          <h3 className="text-sm font-medium">Vorhandene Leuchten</h3>
          <p className="text-sm text-muted">Setze auf 0, was in der neuen Decke wegfällt.</p>
          <div className="mt-2 divide-y divide-line border-y border-line">
            {lamps.map((item) => (
              <QuantityField key={item.code} label={item.label} unit="Stk." step={1} decimals={0} max={1000} value={proposal.lamps[item.code]}
                onChange={(count) => onChange({ ...proposal, lamps: { ...proposal.lamps, [item.code]: count } })} />
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onDiscard}>Verwerfen</Button>
        <Button disabled={!isValidShape(proposal.shape)} onClick={() => onApply(proposal)}>Masse übernehmen</Button>
      </div>
    </div>
  );
}
