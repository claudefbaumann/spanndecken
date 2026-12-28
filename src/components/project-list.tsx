"use client";

import { Copy, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { deleteProject, duplicateProject } from "@/actions/projects";
import { formatRappen } from "@/lib/domain/pricing";
import { projectStatuses, statusLabels, type ProjectStatus } from "@/lib/domain/types";
import { ConfirmButton } from "./ui/confirm";
import { Button, Notice } from "./ui/controls";
import { inputClass } from "./ui/controls-class";
import { StatusBadge } from "./ui/status";

export type ProjectRow = {
  id: string; title: string; status: ProjectStatus; changed: string; place: string; rooms: number; total: number; customer: string; owner?: string;
  requestedAt: string | null; releasedAt: string | null;
};

export function ProjectList({ rows, admin = false }: { rows: ProjectRow[]; admin?: boolean }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<ProjectStatus | "">("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return rows.filter((row) => {
      const text = `${row.title} ${row.place} ${row.customer} ${row.owner ?? ""}`.toLowerCase();
      return (!status || row.status === status) && words.every((word) => text.includes(word));
    });
  }, [rows, query, status]);

  return (
    <div>
      {(admin || rows.length > 6) && (
        <div className="mb-4 flex flex-wrap gap-3">
          <label className="relative min-w-56 flex-1">
            <span className="sr-only">Projekte suchen</span>
            <Search size={18} aria-hidden className="absolute left-3 top-3.5 text-muted" />
            <input type="search" className={`${inputClass} pl-10`} placeholder="Name, Ort oder Kunde" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <select aria-label="Status filtern" className={`${inputClass} w-auto!`} value={status} onChange={(event) => setStatus(event.target.value as ProjectStatus | "")}>
            <option value="">Alle Status</option>
            {projectStatuses.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}
          </select>
        </div>
      )}
      {error && <div className="mb-4"><Notice tone="danger">{error}</Notice></div>}
      {shown.length === 0 && <p className="py-10 text-muted">Keine Projekte gefunden.</p>}
      <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface">
        {shown.map((row) => (
          <li key={row.id} className="relative flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-4 hover:bg-brand-soft/50 sm:px-6">
            <div className="min-w-0 flex-1 basis-60">
              <h2 className="truncate text-lg font-medium">
                <Link href={`/projekte/${row.id}`} className="after:absolute after:inset-0">{row.title}</Link>
              </h2>
              <p className="truncate text-sm text-muted">
                {[row.customer, row.place, row.rooms === 1 ? "1 Raum" : `${row.rooms} Räume`, `geändert ${row.changed}`, row.owner && `von ${row.owner}`].filter(Boolean).join(" · ")}
              </p>
            </div>
            <StatusBadge status={row.status} />
            <span className="ml-auto text-right font-medium tabular-nums sm:w-36">{formatRappen(row.total)}</span>
            <div className="relative z-10 flex">
              {!admin && (
                <Button variant="ghost" className="px-3" aria-label={`${row.title} duplizieren`} disabled={pending}
                  onClick={() => start(async () => { const result = await duplicateProject(row.id); setError(result.ok ? undefined : result.error); })}>
                  <Copy size={18} aria-hidden />
                </Button>
              )}
              {(admin || row.status === "entwurf") && (
                <ConfirmButton variant="ghost" danger className="px-3" label={`${row.title} löschen`} title="Projekt löschen?" confirmLabel="Löschen"
                  text={`«${row.title}» wird mit allen Räumen und Dateien endgültig gelöscht.`} action={() => deleteProject(row.id)}>
                  <Trash2 size={18} aria-hidden />
                </ConfirmButton>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
