"use client";

import { FileText, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { deleteFile, prepareUpload } from "@/actions/projects";
import { ConfirmButton } from "@/components/ui/confirm";
import { Button, Notice } from "@/components/ui/controls";
import type { FileKind, ProjectFile } from "@/lib/data";

const byExtension: Record<string, string> = { heic: "image/heic", heif: "image/heif", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf" };
const typeOf = (file: File) => file.type || byExtension[file.name.split(".").pop()?.toLowerCase() ?? ""] || "";

export function FileSection({ projectId, kind, title, hint, files, onChange, disabled, roomId = null, max, accept, prepare }: {
  projectId: string; kind: FileKind; title: string; hint: string; files: ProjectFile[]; disabled: boolean;
  onChange: (update: (files: ProjectFile[]) => ProjectFile[]) => void;
  /** Nur für Dateien, die zu einem einzelnen Raum gehören. */
  roomId?: string | null; max?: number; accept?: string;
  /** Bearbeitet die Datei vor dem Hochladen. */
  prepare?: (file: File) => Promise<File>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const own = files.filter((file) => file.kind === kind && file.room_id === roomId);

  async function upload(list: FileList) {
    setBusy(true);
    setError(undefined);
    let count = own.length;
    for (const original of list) {
      if (max && count >= max) { setError(`Höchstens ${max} Dateien.`); break; }
      let file = original;
      if (prepare) {
        try {
          file = await prepare(original);
        } catch (problem) {
          setError(`${original.name}: ${problem instanceof Error ? problem.message : "Datei nicht lesbar."}`);
          continue;
        }
      }
      const mimeType = typeOf(file);
      try {
        const prepared = await prepareUpload({ projectId, kind, roomId, name: file.name.slice(-200), size: file.size, mimeType });
        if (!prepared.ok) { setError(`${file.name}: ${prepared.error}`); continue; }
        const response = await fetch(prepared.uploadUrl, { method: "PUT", body: file, headers: { "content-type": mimeType } }).catch(() => null);
        if (!response?.ok) {
          await deleteFile(prepared.fileId);
          setError(`${file.name} konnte nicht hochgeladen werden.`);
          continue;
        }
        count++;
        onChange((current) => [...current, { id: prepared.fileId, kind, room_id: roomId, name: file.name, mime_type: mimeType, url: URL.createObjectURL(file) }]);
      } catch {
        setError(`${file.name} konnte nicht hochgeladen werden. Prüfe deine Verbindung.`);
      }
    }
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  return (
    <section>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-medium">{title}</h3>
          <p className="text-sm text-muted">{hint}</p>
        </div>
        {!disabled && (
          <>
            <input ref={input} type="file" multiple={kind !== "druckmotiv"} className="sr-only" tabIndex={-1} aria-label={`${title}: Dateien wählen`}
              accept={accept ?? (kind === "druckmotiv" ? ".jpg,.jpeg,.png,.webp" : ".jpg,.jpeg,.png,.webp,.heic,.heif,.pdf")}
              onChange={(event) => { if (event.target.files?.length) void upload(event.target.files); }} />
            <Button variant="secondary" disabled={busy} onClick={() => input.current?.click()} aria-label={`${title} hochladen`}>
              <Upload size={17} aria-hidden /> {busy ? "Lädt …" : "Hochladen"}
            </Button>
          </>
        )}
      </div>
      {error && <div className="mt-3"><Notice tone="danger">{error}</Notice></div>}
      {own.length > 0 && (
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {own.map((file) => (
            <li key={file.id} className="relative overflow-hidden rounded-lg border border-line bg-surface">
              <a href={file.url ?? undefined} target="_blank" rel="noopener noreferrer" className="block">
                {file.url && /jpeg|png|webp/.test(file.mime_type) ? (
                  // eslint-disable-next-line @next/next/no-img-element -- signierte, private Adresse
                  <img src={file.url} alt="" className="aspect-[4/3] w-full object-cover" />
                ) : (
                  <span className="flex aspect-[4/3] items-center justify-center text-muted"><FileText aria-hidden /></span>
                )}
                <span className="block truncate px-2 py-1.5 text-sm">{file.name}</span>
              </a>
              {!disabled && (
                <ConfirmButton variant="secondary" danger className="absolute! right-1 top-1 min-h-9 px-2" label={`${file.name} löschen`}
                  title="Datei löschen?" text={`«${file.name}» wird endgültig entfernt.`} confirmLabel="Löschen"
                  action={() => deleteFile(file.id)} onDone={() => onChange((current) => current.filter((f) => f.id !== file.id))}>
                  <Trash2 size={16} aria-hidden />
                </ConfirmButton>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
