import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OfferReview } from "@/components/admin/offer-review";
import { RoomSummary } from "@/components/room-summary";
import { buttonClass } from "@/components/ui/controls-class";
import { StatusBadge } from "@/components/ui/status";
import { getPriceBasis, getProject, getProjectFiles, getReleaseMail, requireAdmin, type FileKind } from "@/lib/data";
import { calculate } from "@/lib/domain/pricing";
import { mailConfig } from "@/lib/env";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Offerte prüfen" };

const kindLabels: Record<FileKind, string> = {
  grundriss: "Grundriss", bestand: "Bestand", einbauten: "Einbauten", druckmotiv: "Druckmotiv", vermessung: "Vermessung",
};
const channelLabels = { mail: "E-Mail", telefon: "Telefon", termin: "Termin vor Ort" };

export default async function Page({ params }: PageProps<"/admin/anfragen/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const { project, basis, terms } = await getProject(id);
  if (project.status === "entwurf") notFound();
  const files = await getProjectFiles(project.id);
  const { contact, site, rooms } = project.config;
  const reviewing = project.status === "angefragt";
  const mailedAt = project.released_at && (await getReleaseMail(project.id, project.released_at));
  const details: [string, React.ReactNode][] = [
    ["Kunde", `${contact.firstName} ${contact.lastName}`.trim()],
    ["Adresse", [site.street, `${site.zip} ${site.city}`.trim()].filter(Boolean).join(", ")],
    ["Telefon", contact.phone && <a className="underline underline-offset-4" href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}>{contact.phone}</a>],
    ["E-Mail", contact.email && <a className="break-all underline underline-offset-4" href={`mailto:${contact.email}`}>{contact.email}</a>],
    ["Kontakt erwünscht per", contact.via && channelLabels[contact.via]],
    ["Stockwerk", site.floor === 0 ? "Erdgeschoss" : String(site.floor)],
    ["Parkmöglichkeit", site.parking === null ? "keine Angabe" : site.parking ? "Ja" : "Nein"],
    ["Angefragt am", project.requested_at && formatDate(project.requested_at)],
    ["Offertnummer", project.released_at && project.offer_number],
    ["Freigegeben am", project.released_at && formatDate(project.released_at)],
  ];

  return (
    <>
      <Link href="/admin/anfragen" className="text-sm underline underline-offset-4">Alle Offertanfragen</Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h2 className="text-2xl font-semibold tracking-tight">{project.title}</h2>
        <StatusBadge status={project.status} />
        <Link href={`/projekte/${project.id}`} className={buttonClass("secondary", "sm:ml-auto")}>{reviewing ? "Konfiguration anpassen" : "Konfiguration ansehen"}</Link>
      </div>
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6 rounded-2xl bg-surface p-4 sm:p-5">
          <dl className="space-y-2 text-sm">
            {details.filter(([, value]) => value).map(([label, value]) => <div key={label}><dt className="text-muted">{label}</dt><dd>{value}</dd></div>)}
          </dl>
          {contact.note && <section><h3 className="font-semibold">Bemerkung</h3><p className="mt-1 whitespace-pre-wrap text-sm">{contact.note}</p></section>}
          <section><h3 className="mb-1 font-semibold">Räume</h3><RoomSummary rooms={rooms} catalog={basis.catalog} /></section>
          <section>
            <h3 className="font-semibold">Dateien</h3>
            {files.length === 0 ? <p className="mt-1 text-sm text-muted">Keine Dateien</p> : (
              <ul className="mt-1 text-sm">
                {files.map((file) => (
                  <li key={file.id} className="py-1">
                    <span className="text-muted">{kindLabels[file.kind]}: </span>
                    {file.url ? <a href={file.url} target="_blank" rel="noreferrer" className="break-all underline underline-offset-4">{file.name}</a> : file.name}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <OfferReview key={project.version} project={{ id: project.id, version: project.version, status: project.status, config: project.config, overrides: project.price_overrides, terms }}
          mail={{ enabled: mailConfig() !== null, sentOn: mailedAt ? formatDate(mailedAt) : null }}
          basis={reviewing ? await getPriceBasis() : basis} seenTotal={reviewing && project.price_snapshot ? calculate(project.config, project.price_snapshot).total : null} />
      </div>
    </>
  );
}
