"use client";

import { Check, CircleAlert, Plus, Printer, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition, type MouseEvent } from "react";
import { changeStatus, deleteFile } from "@/actions/projects";
import { PriceTable } from "@/components/price-table";
import { Viewer } from "@/components/scene/viewer";
import { ConfirmButton } from "@/components/ui/confirm";
import { Button, ChoiceGroup, Field, NumberField, Notice, TextField } from "@/components/ui/controls";
import { buttonClass, inputClass } from "@/components/ui/controls-class";
import { StatusBadge } from "@/components/ui/status";
import type { ProjectFile } from "@/lib/data";
import { calculate, formatRappen } from "@/lib/domain/pricing";
import { findIssues, isValidZip, newRoom, steps, type Issue, type StepId } from "@/lib/domain/project";
import { type PriceBasis, type OfferTerms, type ProjectConfig, type ProjectStatus, type Room } from "@/lib/domain/types";
import { FileSection } from "./files";
import { PhotoMeasure } from "./photo-measure";
import { CeilingStep, QuantityStep, RoomStep } from "./room-steps";
import { savedVersions, useAutosave, type SaveState } from "./use-autosave";

const roomStepIds: StepId[] = ["raum", "decke", "licht", "extras"];

type Props = {
  project: { id: string; title: string; status: ProjectStatus; version: number; config: ProjectConfig; released: boolean };
  basis: PriceBasis; terms: OfferTerms; initialFiles: ProjectFile[]; isAdmin: boolean; photoMeasurement: boolean;
};

export function Configurator({ project, basis, terms, initialFiles, isAdmin, photoMeasurement }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(project.title);
  const [config, setConfig] = useState(project.config);
  const [files, setFiles] = useState(initialFiles);
  const [step, setStep] = useState<StepId>("raum");
  const [roomId, setRoomId] = useState(config.rooms[0].id);
  const [showIssues, setShowIssues] = useState(false);
  const [statusError, setStatusError] = useState<string>();
  const [pending, start] = useTransition();
  const details = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const readOnly = project.status !== "entwurf" && !(isAdmin && project.status === "angefragt");
  const { state, flush } = useAutosave(project.id, project.version, { title, config }, !readOnly);

  // Nach «Zurück» im Browser kann die Seite aus dem Zwischenspeicher stammen.
  const stale = (savedVersions.get(project.id) ?? 0) > project.version && state.status === "saved" && config === project.config;
  useEffect(() => { if (stale) router.refresh(); }, [stale, router]);

  const calculation = useMemo(() => calculate(config, basis, terms), [config, basis, terms]);
  const issues = useMemo(() => findIssues(config), [config]);
  const room = config.rooms.find((r) => r.id === roomId) ?? config.rooms[0];
  const motif = files.findLast((file) => file.kind === "druckmotiv")?.url ?? null;

  const patchRoom = (patch: Partial<Room>) =>
    setConfig((c) => ({ ...c, rooms: c.rooms.map((r) => (r.id === room.id ? { ...r, ...patch } : r)) }));
  const patchSite = (patch: Partial<ProjectConfig["site"]>) => setConfig((c) => ({ ...c, site: { ...c.site, ...patch } }));
  const patchContact = (patch: Partial<ProjectConfig["contact"]>) => setConfig((c) => ({ ...c, contact: { ...c.contact, ...patch } }));

  function addRoom() {
    const names = new Set(config.rooms.map((r) => r.name));
    let n = config.rooms.length + 1;
    while (names.has(`Raum ${n}`)) n++;
    const created = newRoom(basis.catalog, `Raum ${n}`);
    setConfig((c) => ({ ...c, rooms: [...c.rooms, created] }));
    setRoomId(created.id);
    setStep("raum");
  }
  function goTo(id: StepId) {
    setStep(id);
    panel.current?.scrollIntoView({ block: "start" });
    panel.current?.focus({ preventScroll: true });
  }
  function openIssue(issue: Issue) {
    if (issue.roomId) setRoomId(issue.roomId);
    goTo(issue.step);
  }
  const moveTo = (status: ProjectStatus) => start(async () => {
    setStatusError(undefined);
    if (!readOnly && !(await flush())) return;
    const result = await changeStatus(project.id, status);
    if (!result.ok) return setStatusError(result.error);
    router.refresh();
  });
  const openAfterSaving = (href: string) => async (event: MouseEvent) => {
    event.preventDefault();
    if (readOnly || (await flush())) router.push(href);
  };
  function request() {
    setShowIssues(true);
    if (issues.length > 0) return goTo("kontakt");
    moveTo("angefragt");
  }

  const issueFor = (field: string) => (showIssues ? issues.find((i) => i.field === field)?.message : undefined);
  const stepIndex = steps.findIndex((s) => s.id === step);
  const nextStep = steps[stepIndex + 1];
  const roomProps = { room, catalog: basis.catalog, disabled: readOnly, onChange: patchRoom };
  const fileProps = { projectId: project.id, files, onChange: setFiles, disabled: readOnly };

  return (
    <main id="inhalt" className="lg:grid lg:h-[calc(100dvh-3.75rem)] lg:grid-cols-[minmax(0,1fr)_30rem]">
      <Viewer room={room} catalog={basis.catalog} motifUrl={motif} className="h-[36dvh] min-h-60 sm:h-[42dvh] max-lg:max-h-96 max-lg:tall:sticky max-lg:top-0 max-lg:z-20 lg:h-full" />

      <div className="flex min-h-0 flex-col border-line bg-paper lg:border-l">
        <div className="border-b border-line bg-surface px-4 pb-2 pt-4 sm:px-6">
          <div className="flex items-center gap-3">
            <TitleInput label="Projektname" value={title} onChange={setTitle} disabled={readOnly} className="text-xl font-semibold tracking-tight" />
            <StatusBadge status={project.status} />
          </div>
          <div className="mt-1 min-h-6"><SaveIndicator state={state} readOnly={readOnly} onRetry={flush} /></div>
          <nav aria-label="Schritte" className="tab-strip -mx-1 mt-2 flex gap-0.5 overflow-x-auto pb-1">
            {steps.map((s) => (
              <button key={s.id} type="button" aria-current={s.id === step ? "step" : undefined} onClick={() => setStep(s.id)}
                className="min-h-11 shrink-0 rounded-md px-2 text-sm font-medium text-muted -outline-offset-2 hover:bg-brand-soft hover:text-ink aria-[current]:bg-brand aria-[current]:text-white">
                {s.label}
                {showIssues && issues.some((i) => i.step === s.id) && <><span aria-hidden="true"> •</span><span className="sr-only"> (Angaben fehlen)</span></>}
              </button>
            ))}
          </nav>
        </div>

        <div ref={panel} tabIndex={-1} role="group" aria-label={steps[stepIndex].label} className="flex-1 scroll-mt-[36dvh] sm:scroll-mt-[42dvh] space-y-6 px-4 py-6 outline-none sm:px-6 lg:overflow-y-auto">
          {readOnly && (
            <Notice>
              {project.status === "angefragt" ? "Dieses Projekt ist angefragt und darum schreibgeschützt. Ziehe die Anfrage zurück, um es zu ändern." : isAdmin ? "Die Preise dieser Offerte sind abgelegt. Nimm die Freigabe zurück, um sie zu ändern."
                : project.status === "offeriert" ? "Deine Offerte ist bereit. Das Projekt ist darum schreibgeschützt." : "Dieses Projekt ist abgeschlossen und schreibgeschützt."}
            </Notice>
          )}

          {roomStepIds.includes(step) && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Räume">
                {config.rooms.length > 1 && config.rooms.map((r) => (
                  <button key={r.id} type="button" aria-pressed={r.id === room.id} onClick={() => setRoomId(r.id)}
                    className="min-h-11 max-w-48 truncate rounded-lg border border-control bg-surface px-3 text-[0.95rem] hover:border-brand aria-pressed:border-brand aria-pressed:bg-brand-soft aria-pressed:font-medium">
                    {r.name}
                  </button>
                ))}
                {!readOnly && config.rooms.length < 30 && (
                  <Button variant="secondary" className="px-3" onClick={addRoom}><Plus size={17} aria-hidden /> Raum hinzufügen</Button>
                )}
              </div>
              {step === "raum" && (
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <span className="mb-1.5 block text-sm font-medium" aria-hidden="true">Bezeichnung</span>
                    <TitleInput key={room.id} label="Bezeichnung des Raums" value={room.name} maxLength={80} onChange={(name) => patchRoom({ name })} disabled={readOnly} framed />
                  </div>
                  {config.rooms.length > 1 && !readOnly && (
                    <ConfirmButton variant="secondary" danger className="px-3" label={`${room.name} entfernen`} title="Raum entfernen?" text={`«${room.name}» und alle Angaben dazu werden entfernt.`}
                      confirmLabel="Entfernen" action={async () => {
                        for (const file of files.filter((f) => f.room_id === room.id)) {
                          const removed = await deleteFile(file.id);
                          if (!removed.ok) return removed;
                          setFiles((current) => current.filter((f) => f.id !== file.id));
                        }
                        const rest = config.rooms.filter((r) => r.id !== room.id);
                        setConfig({ ...config, rooms: rest });
                        setRoomId(rest[0].id);
                        return { ok: true };
                      }}><Trash2 size={18} aria-hidden /></ConfirmButton>
                  )}
                </div>
              )}
            </div>
          )}

          {step === "raum" && !readOnly && photoMeasurement && (
            <PhotoMeasure key={`f${room.id}`} projectId={project.id} room={room} catalog={basis.catalog} files={files} onFiles={setFiles} onApply={patchRoom} />
          )}
          {step === "raum" && <RoomStep key={room.id} {...roomProps} />}
          {step === "decke" && (
            <>
              <CeilingStep key={room.id} {...roomProps} />
              {room.print && <FileSection {...fileProps} kind="druckmotiv" title="Druckmotiv" hint="Erscheint im 3D-Modell. Ohne Bild siehst du einen Beispielhimmel." />}
            </>
          )}
          {step === "licht" && <QuantityStep key={`l${room.id}`} {...roomProps} group="light" />}
          {step === "extras" && <QuantityStep key={`e${room.id}`} {...roomProps} group="extra" />}

          {step === "standort" && (
            <div className="space-y-5">
              <TextField label="Strasse und Nummer" optional autoComplete="street-address" maxLength={120} value={config.site.street} disabled={readOnly} onChange={(event) => patchSite({ street: event.target.value })} />
              <div className="grid grid-cols-[7rem_1fr] gap-4">
                <TextField label="PLZ" inputMode="numeric" autoComplete="postal-code" maxLength={4} value={config.site.zip} disabled={readOnly}
                  error={issueFor("zip") ?? (config.site.zip.length === 4 && !isValidZip(config.site.zip) ? "Ungültige PLZ" : undefined)}
                  onChange={(event) => patchSite({ zip: event.target.value })} />
                <TextField label="Ort" autoComplete="address-level2" maxLength={80} value={config.site.city} disabled={readOnly} onChange={(event) => patchSite({ city: event.target.value })} />
              </div>
              <NumberField label="Stockwerk" min={-10} max={100} value={config.site.floor} disabled={readOnly} hint="0 = Erdgeschoss, Untergeschosse mit Minus"
                onChange={(floor) => floor !== null && patchSite({ floor })} />
              <ChoiceGroup legend="Parkmöglichkeit" columns="grid-cols-2" disabled={readOnly}
                value={config.site.parking === null ? null : config.site.parking ? "ja" : "nein"}
                options={[{ value: "ja", label: "Ja" }, { value: "nein", label: "Nein" }]} onChange={(value) => patchSite({ parking: value === "ja" })} />
              {isAdmin && (
                <NumberField label="Anzahl Anfahrten" min={1} max={100} value={config.site.trips} disabled={readOnly} hint="Nur für Admins sichtbar"
                  onChange={(trips) => trips !== null && patchSite({ trips })} />
              )}
            </div>
          )}

          {step === "dateien" && (
            <div className="space-y-7">
              <p className="text-sm text-muted">Bilder oder PDF bis 10 MB. Je genauer die Unterlagen, desto genauer die Offerte.</p>
              <FileSection {...fileProps} kind="grundriss" title="Grundriss" hint="Plan oder Skizze" />
              <FileSection {...fileProps} kind="bestand" title="Fotos vom Bestand" hint="Heutiger Zustand des Raums" />
              <FileSection {...fileProps} kind="einbauten" title="Fotos der Einbauten" hint="Lampen, Melder, Lüftung" />
            </div>
          )}

          {step === "kontakt" && (
            <div className="space-y-5">
              {showIssues && issues.length > 0 && (
                <div role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-danger">
                  <p className="font-medium">Für die Anfrage fehlt noch:</p>
                  <ul className="mt-1">
                    {issues.map((issue) => (
                      <li key={issue.field + issue.roomId}><button type="button" className="min-h-8 underline underline-offset-4" onClick={() => openIssue(issue)}>{issue.message}</button></li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Name" autoComplete="family-name" maxLength={80} value={config.contact.lastName} disabled={readOnly} error={issueFor("lastName")} onChange={(e) => patchContact({ lastName: e.target.value })} />
                <TextField label="Vorname" optional autoComplete="given-name" maxLength={80} value={config.contact.firstName} disabled={readOnly} onChange={(e) => patchContact({ firstName: e.target.value })} />
              </div>
              <TextField label="Telefon" type="tel" autoComplete="tel" maxLength={40} value={config.contact.phone} disabled={readOnly} error={issueFor("phone")} onChange={(e) => patchContact({ phone: e.target.value })} />
              <TextField label="E-Mail" type="email" autoComplete="email" maxLength={200} value={config.contact.email} disabled={readOnly} error={issueFor("email")} onChange={(e) => patchContact({ email: e.target.value })} />
              <ChoiceGroup legend="Kontakt erwünscht per" value={config.contact.via} disabled={readOnly} columns="grid-cols-1 sm:grid-cols-3" onChange={(via) => patchContact({ via })}
                options={[{ value: "mail", label: "E-Mail" }, { value: "telefon", label: "Telefon" }, { value: "termin", label: "Termin vor Ort" }]} />
              <Field label="Bemerkung" optional>
                {(field) => <textarea {...field} rows={4} maxLength={2000} className={`${inputClass} py-2`} value={config.contact.note} disabled={readOnly} onChange={(e) => patchContact({ note: e.target.value })} />}
              </Field>
            </div>
          )}

          {nextStep && <Button variant="secondary" className="w-full" onClick={() => goTo(nextStep.id)}>Weiter zu {nextStep.label}</Button>}
        </div>

        <footer className="tall:sticky bottom-0 z-20 border-t border-line bg-surface px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 lg:static">
          {statusError && <p role="alert" className="mb-2 text-sm text-danger">{statusError}</p>}
          <div className="flex items-end justify-between gap-3">
            <button type="button" className="rounded text-left" onClick={() => details.current?.showModal()}>
              <span className="block text-sm text-muted">{project.released ? "Preis" : "Richtpreis"} inkl. MWST</span>
              <span className="block text-2xl font-semibold tracking-tight" data-testid="total">{formatRappen(calculation.total)}</span>
              <span className="text-sm underline underline-offset-4">Aufschlüsselung</span>
            </button>
            {isAdmin && project.status !== "entwurf" ? (
              <Link href={`/admin/anfragen/${project.id}`} className={buttonClass("primary")} onClick={openAfterSaving(`/admin/anfragen/${project.id}`)}>
                {project.status === "angefragt" ? "Prüfen und freigeben" : "Zur Offerte"}
              </Link>
            ) : project.status === "entwurf" ? (
              <Button disabled={pending} onClick={request}>{pending ? "Einen Moment …" : "Offerte anfragen"}</Button>
            ) : project.status === "angefragt" ? (
              <Button variant="secondary" disabled={pending} onClick={() => moveTo("entwurf")}>Anfrage zurückziehen</Button>
            ) : (
              <Link href={`/projekte/${project.id}/offerte`} className={buttonClass("primary")}>Offerte ansehen</Link>
            )}
          </div>
        </footer>
      </div>

      <dialog ref={details} aria-label="Aufschlüsselung" className="m-auto max-h-[90dvh] w-[min(44rem,calc(100vw-1.5rem))] rounded-2xl bg-surface p-5 text-ink sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 className="text-2xl font-semibold tracking-tight">Aufschlüsselung</h2>
          <Button variant="ghost" className="-mr-2 -mt-1 px-3" aria-label="Schliessen" onClick={() => details.current?.close()}><X size={20} aria-hidden /></Button>
        </div>
        <PriceTable calculation={calculation} />
        <Link href={`/projekte/${project.id}/offerte`} className={buttonClass("secondary", "mt-6")}
          onClick={openAfterSaving(`/projekte/${project.id}/offerte`)}>
          <Printer size={17} aria-hidden /> {project.released ? "Offerte" : "Richtofferte"} ansehen
        </Link>
      </dialog>
    </main>
  );
}

function SaveIndicator({ state, readOnly, onRetry }: { state: SaveState; readOnly: boolean; onRetry: () => void }) {
  if (readOnly) return null;
  if (state.status === "error" || state.status === "conflict") {
    return (
      <p role="alert" className="flex flex-wrap items-center gap-x-2 text-sm text-danger">
        <CircleAlert size={16} aria-hidden /> {state.message}
        <button type="button" className="underline underline-offset-4" onClick={() => (state.status === "conflict" ? location.reload() : onRetry())}>
          {state.status === "conflict" ? "Neu laden" : "Nochmals speichern"}
        </button>
      </p>
    );
  }
  return (
    <p role="status" className="flex items-center gap-1.5 text-sm text-muted">
      {state.status === "saved" ? <><Check size={16} aria-hidden /> Gespeichert</> : "Speichert …"}
    </p>
  );
}

/** Übernimmt nur nicht leere Namen; ein leeres Feld springt beim Verlassen zurück. */
function TitleInput({ label, value, onChange, disabled, framed, className = "", maxLength = 120 }: {
  label: string; value: string; onChange: (value: string) => void; disabled: boolean; framed?: boolean; className?: string; maxLength?: number;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input aria-label={label} value={draft ?? value} disabled={disabled} maxLength={maxLength} onBlur={() => setDraft(null)}
      onChange={(event) => { setDraft(event.target.value); if (event.target.value.trim()) onChange(event.target.value.trim()); }}
      className={framed ? inputClass : `-mx-2 min-h-11 min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 hover:border-line ${className}`} />
  );
}
