import type { Metadata } from "next";
import Link from "next/link";
import type { ProjectRow } from "@/components/project-list";
import { requireAdmin } from "@/lib/data";
import { formatRappen } from "@/lib/domain/pricing";
import { formatDate } from "@/lib/format";
import { projectRows } from "@/lib/project-rows";

export const metadata: Metadata = { title: "Offertanfragen" };

export default async function Page() {
  await requireAdmin();
  const rows = await projectRows("all", ["angefragt", "offeriert"]);
  const open = rows.filter((row) => row.status === "angefragt").sort((a, b) => (a.requestedAt ?? "").localeCompare(b.requestedAt ?? ""));
  const released = rows.filter((row) => row.status === "offeriert").sort((a, b) => (b.releasedAt ?? "").localeCompare(a.releasedAt ?? ""));
  return (
    <div className="space-y-10">
      <Section title="Zu prüfen" empty="Zurzeit sind keine Anfragen offen." rows={open} when={(row) => row.requestedAt && `angefragt ${formatDate(row.requestedAt)}`} />
      <Section title="Freigegeben" empty="Noch keine freigegebenen Offerten." rows={released} when={(row) => row.releasedAt && `freigegeben ${formatDate(row.releasedAt)}`} />
      <p className="text-sm text-muted">Angenommene und abgelehnte Offerten findest du unter <Link href="/admin" className="underline underline-offset-4">Projekte</Link>.</p>
    </div>
  );
}

function Section({ title, empty, rows, when }: { title: string; empty: string; rows: ProjectRow[]; when: (row: ProjectRow) => string | null }) {
  return (
    <section>
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      {rows.length === 0 ? <p className="mt-2 text-muted">{empty}</p> : (
        <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl bg-surface">
          {rows.map((row) => (
            <li key={row.id} className="relative flex flex-wrap items-center gap-x-5 gap-y-1 px-4 py-4 hover:bg-brand-soft/50 sm:px-6">
              <div className="min-w-0 flex-1 basis-60">
                <h3 className="truncate text-lg font-medium"><Link href={`/admin/anfragen/${row.id}`} className="after:absolute after:inset-0">{row.title}</Link></h3>
                <p className="truncate text-sm text-muted">{[row.customer, row.place, row.rooms === 1 ? "1 Raum" : `${row.rooms} Räume`, when(row)].filter(Boolean).join(" · ")}</p>
              </div>
              <span className="ml-auto font-medium tabular-nums">{formatRappen(row.total)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
