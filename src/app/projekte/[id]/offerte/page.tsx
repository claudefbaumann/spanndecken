import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/logo.png";
import { AppHeader } from "@/components/app-header";
import { PriceTable } from "@/components/price-table";
import { PrintButton } from "@/components/print-button";
import { Notice } from "@/components/ui/controls";
import { buttonClass } from "@/components/ui/controls-class";
import { getProject } from "@/lib/data";
import { calculate } from "@/lib/domain/pricing";

export const metadata: Metadata = { title: "Richtofferte" };

export default async function Page({ params }: PageProps<"/projekte/[id]/offerte">) {
  const { id } = await params;
  const { project, basis, user } = await getProject(id);
  const { contact, site, rooms } = project.config;
  const { settings, catalog } = basis;
  const calculation = calculate(project.config, basis);
  const label = (code: string) => catalog.find((item) => item.code === code)?.label;
  const date = new Date(project.updated_at).toLocaleDateString("de-CH", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Zurich" });
  const company = [settings.company_name, ...settings.company_address.split("\n"), settings.company_phone, settings.company_email].filter(Boolean);

  return (
    <>
      <AppHeader isAdmin={user.isAdmin} />
      <main id="inhalt" className="mx-auto max-w-3xl px-4 py-8 print:max-w-none print:p-0">
        <div className="mb-6 flex flex-wrap justify-between gap-3 print:hidden">
          <Link href={`/projekte/${project.id}`} className={buttonClass("secondary")}>Zurück zum Projekt</Link>
          <PrintButton />
        </div>
        <article className="rounded-2xl bg-surface p-6 sm:p-10 print:rounded-none print:p-0">
          <Image src={logo} alt="Spanndecke Schweiz GmbH" loading="eager" className="mb-8 h-14 w-auto" />
          <div className="flex flex-wrap justify-between gap-6 text-sm">
            <address className="not-italic leading-relaxed">{company.map((line) => <div key={line}>{line}</div>)}</address>
            <address className="not-italic leading-relaxed">
              <div>{contact.firstName} {contact.lastName}</div>
              <div>{site.zip} {site.city}</div>
              <div>{contact.phone}</div>
              <div>{contact.email}</div>
            </address>
          </div>
          <h1 className="mt-10 text-3xl font-semibold tracking-tight">Richtofferte</h1>
          <p className="mt-1 text-muted">{project.title}, Stand {date}</p>
          {calculation.usesPlaceholders && (
            <div className="mt-5 print:border print:border-notice-ink"><Notice>Beispielrechnung: Die Ansätze sind Platzhalter und keine echten Preise.</Notice></div>
          )}
          <ul className="mt-6 space-y-1 text-sm">
            {rooms.map((room) => (
              <li key={room.id}>
                <strong className="font-medium">{room.name}:</strong> Raumhöhe {room.heightCm} cm, Abhängehöhe {label(room.height)}, {label(room.surface)},{" "}
                {room.color === "wunschfarbe" ? `Wunschfarbe ${room.customHex}` : label(room.color)}
                {room.estimated && ", Masse aus Fotos geschätzt"}
              </li>
            ))}
          </ul>
          {rooms.some((room) => room.estimated) && (
            <div className="mt-5 print:border print:border-notice-ink"><Notice>Geschätzte Masse sind vor der Bestellung vor Ort zu messen. Der Preis kann sich dadurch ändern.</Notice></div>
          )}
          <div className="mt-8"><PriceTable calculation={calculation} /></div>
          {contact.note && <p className="mt-8 whitespace-pre-wrap text-sm"><strong className="font-medium">Bemerkung:</strong> {contact.note}</p>}
          <p className="mt-8 text-sm text-muted">Unverbindlicher Richtpreis auf Basis der gemachten Angaben. Der verbindliche Preis folgt nach Prüfung oder Besichtigung vor Ort.</p>
        </article>
      </main>
    </>
  );
}
