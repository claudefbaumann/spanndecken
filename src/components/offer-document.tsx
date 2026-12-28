import type { Branding } from "@/lib/data";
import { calculate, formatNumber, type PriceLine, type PriceSection } from "@/lib/domain/pricing";
import { unitLabels, type CatalogItem, type PriceBasis, type ProjectConfig, type Room } from "@/lib/domain/types";
import { formatDate } from "@/lib/format";
import { Logo } from "./brand";
import { Notice } from "./ui/controls";

const twoDecimals = new Intl.NumberFormat("de-CH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const amount = (rappen: number) => twoDecimals.format(rappen / 100);
const unit = (line: PriceLine) => (line.unit === "pauschal" ? "pausch." : unitLabels[line.unit]);

/** Ort des Absenders: letzte Zeile der Adresse ohne Postleitzahl. */
const senderTown = (address: string) => address.trim().split("\n").at(-1)!.replace(/^(CH-)?\d{4}\s+/, "").trim();

function roomDetails(room: Room, section: PriceSection, catalog: CatalogItem[]) {
  const label = (code: string) => catalog.find((item) => item.code === code)?.label;
  return [
    `Fläche ${formatNumber(section.metrics!.area)} m², Umfang ${formatNumber(section.metrics!.perimeter)} m`,
    `Raumhöhe ${room.heightCm} cm, Abhängehöhe ${label(room.height) ?? "offen"}`,
    `Decke ${[label(room.surface), room.color === "wunschfarbe" ? `Wunschfarbe ${room.customHex}` : label(room.color)].filter(Boolean).join(", ")}`,
    ...(room.estimated ? ["Masse geschätzt, vor der Bestellung vor Ort zu messen"] : []),
  ];
}

type OfferProject = { title: string; config: ProjectConfig; released_at: string | null; updated_at: string; offer_number: string | null };

/** Offerte als Geschäftsbrief. Der Briefkopf steht im `thead`, damit ihn der Browser auf jeder gedruckten Seite wiederholt. */
export function OfferDocument({ project, basis, logo }: { project: OfferProject; basis: PriceBasis; logo: Branding }) {
  const { contact, site, rooms } = project.config;
  const { settings, catalog } = basis;
  const calculation = calculate(project.config, basis);
  const released = project.released_at;
  const name = `${contact.firstName} ${contact.lastName}`.trim();
  const town = `${site.zip} ${site.city}`.trim();
  const from = senderTown(settings.company_address);
  const date = formatDate(released ?? project.updated_at, "long");
  const rule = "border-t border-ink";

  return (
    <article className="rounded-2xl bg-white px-4 py-6 font-offer text-[0.9rem] leading-snug sm:p-12 print:rounded-none print:p-0 print:text-[10pt]">
      <table role="presentation" className="w-full table-fixed border-collapse">
        <thead>
          <tr><td className="pb-8 print:pb-[8mm]">
            <div className="flex items-end justify-between gap-4 border-b-2 border-gold pb-2">
              <p className="min-w-0 text-base font-bold wrap-anywhere print:text-[11pt]">{settings.company_name}</p>
              <Logo logo={logo} className="h-auto max-h-16 w-auto max-w-[45%] shrink-0 object-contain object-right print:max-h-[17mm]" />
            </div>
            <address className="mt-2 flex flex-wrap gap-x-8 text-sm not-italic leading-snug text-muted print:text-[8.5pt]">
              <span className="whitespace-pre-line">{settings.company_address}</span>
              <span>{settings.company_phone && <span className="block">Telefon {settings.company_phone}</span>}<span className="block wrap-anywhere">{settings.company_email}</span></span>
            </address>
          </td></tr>
        </thead>
        <tbody>
          <tr><td>
            <div className="ml-auto sm:w-[44%] print:w-[44%]">
              <address className="min-h-20 not-italic wrap-anywhere">
                {[name, site.street, town].filter(Boolean).map((line) => <span key={line} className="block">{line}</span>)}
              </address>
              <p className="mt-8">{from && `${from}, `}{date}</p>
            </div>

            <h1 className="mt-10 text-xl font-bold uppercase tracking-[0.18em] wrap-anywhere">
              {released ? "Offerte" : "Richtofferte"}
              {released && project.offer_number && <span className="text-sm"> Nr. {project.offer_number}</span>}
            </h1>
            <dl className="mt-4 grid grid-cols-[5.5rem_minmax(0,1fr)] gap-y-2 font-bold wrap-anywhere">
              {(site.street || town) && <><dt>Objekt:</dt><dd>{[site.street, town].filter(Boolean).join(", ")}</dd></>}
              <dt>Auftrag:</dt><dd>{project.title}</dd>
            </dl>
            <p className="mt-6">Sehr geehrte Damen und Herren</p>
            {settings.offer_intro && <p className="mt-4 whitespace-pre-wrap wrap-anywhere">{settings.offer_intro}</p>}
            {!released && <p className="mt-4">Dieser Richtpreis ist unverbindlich und beruht auf den gemachten Angaben. Die verbindliche Offerte folgt nach unserer Prüfung oder einer Besichtigung vor Ort.</p>}
            {calculation.usesPlaceholders && (
              <div className="mt-5 print:border print:border-notice-ink"><Notice>Beispielrechnung: Die Offerte enthält Beispielpreise und keine echten Ansätze.</Notice></div>
            )}

            {/* Ab hier schmaler Zeilenaufbau auf dem Smartphone: Menge und Ansatz stehen unter der Bezeichnung. */}
            <table className={`mt-6 w-full border-collapse ${rule}`}>
              <thead className="sr-only">
                <tr><th scope="col">Nr.</th><th scope="col">Bezeichnung</th><th scope="col">Einheit</th><th scope="col">Menge</th><th scope="col">Ansatz CHF</th><th scope="col">Betrag CHF</th></tr>
              </thead>
              {calculation.sections.map((section, index) => {
                const room = rooms.find((candidate) => candidate.id === section.id);
                return (
                  <tbody key={section.id}>
                    <tr className="break-inside-avoid break-after-avoid">
                      <td className="w-11 pr-2" />
                      <th scope="colgroup" colSpan={5} className="pb-2 pt-5 text-left font-normal">
                        <h2 className="font-bold wrap-anywhere">{section.title}</h2>
                        {room && section.metrics && (
                          <ul className="mt-2">{roomDetails(room, section, catalog).map((line) => <li key={line} className="pl-3 -indent-3">- {line}</li>)}</ul>
                        )}
                      </th>
                    </tr>
                    {section.lines.map((line, position) => (
                      <tr key={line.code} className="break-inside-avoid align-top">
                        <td className="py-1.5 pr-2">{index + 1}.{String(position + 1).padStart(2, "0")}</td>
                        <td className="py-1.5 pr-3 wrap-anywhere">
                          {line.label}
                          <span className="block text-muted sm:hidden print:hidden">{line.unit === "pauschal" ? "pauschal" : `${twoDecimals.format(line.quantity)} ${unit(line)} à ${twoDecimals.format(line.price)}`}</span>
                        </td>
                        <td className="whitespace-nowrap py-1.5 pr-3 max-sm:hidden print:table-cell">{unit(line)}</td>
                        <td className="whitespace-nowrap py-1.5 pr-3 text-right max-sm:hidden print:table-cell">{twoDecimals.format(line.quantity)}</td>
                        <td className="whitespace-nowrap py-1.5 pr-3 text-right max-sm:hidden print:table-cell">{twoDecimals.format(line.price)}</td>
                        <td className="whitespace-nowrap py-1.5 text-right">{amount(line.amount)}</td>
                      </tr>
                    ))}
                    <tr className="break-inside-avoid break-before-avoid font-bold">
                      <td />
                      <th scope="row" className="pb-3 pt-1.5 text-left">Total {section.title}</th>
                      <td className="max-sm:hidden print:table-cell" /><td className="max-sm:hidden print:table-cell" /><td className="max-sm:hidden print:table-cell" />
                      <td className="whitespace-nowrap pb-3 pt-1.5 text-right">{amount(section.subtotal)}</td>
                    </tr>
                  </tbody>
                );
              })}
            </table>

            <div className="break-inside-avoid">
              <dl className="*:flex *:justify-between *:gap-4">
                <div className={`${rule} py-3 font-bold`}><dt>Total exkl. MWST</dt><dd className="whitespace-nowrap">CHF {amount(calculation.net)}</dd></div>
                <div className="pb-3"><dt>+ MWST {twoDecimals.format(calculation.vatRate)}%, gerundet</dt><dd className="whitespace-nowrap">CHF {amount(calculation.vat)}</dd></div>
                <div className={`${rule} border-b py-2.5 text-base font-bold tracking-wide`}><dt>TOTAL inkl. MWST</dt><dd className="whitespace-nowrap">CHF {amount(calculation.total)}</dd></div>
              </dl>
            </div>

            {contact.note && <p className="mt-6 whitespace-pre-wrap wrap-anywhere"><strong>Ihre Bemerkung:</strong> {contact.note}</p>}
            <div className="mt-8 break-inside-avoid">
              {settings.offer_closing && <p className="whitespace-pre-wrap wrap-anywhere">{settings.offer_closing}</p>}
              <div className="ml-auto mt-8 sm:w-[44%] print:w-[44%]">
                <p>Mit freundlichen Grüssen</p>
                <p className="mt-4 wrap-anywhere">{settings.company_name}</p>
                {released && settings.offer_signatory && <p className="mt-16 wrap-anywhere">{settings.offer_signatory}</p>}
              </div>
            </div>
          </td></tr>
        </tbody>
      </table>
    </article>
  );
}
