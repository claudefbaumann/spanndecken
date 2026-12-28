import type { Branding } from "@/lib/data";
import { calculate, type PriceLine } from "@/lib/domain/pricing";
import { unitLabels, type CatalogItem, type OfferTerms, type PriceBasis, type ProjectConfig, type Room } from "@/lib/domain/types";
import { formatDate } from "@/lib/format";
import { Logo } from "./brand";

const twoDecimals = new Intl.NumberFormat("de-CH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat("de-CH", { maximumFractionDigits: 2 });
const amount = (rappen: number) => twoDecimals.format(rappen / 100);
const quantity = (line: PriceLine) => `${twoDecimals.format(line.quantity)} ${line.unit === "pauschal" ? "pauschal" : unitLabels[line.unit]}`;

const addDays = (date: string, days: number) => new Date(new Date(date).getTime() + days * 86_400_000).toISOString();

/** Text als CSS-Zeichenkette für die Seitenränder beim Drucken. */
const cssText = (text: string) => `"${text.replace(/[^\p{L}\p{N} .,:;@&/()+-]/gu, (char) => `\\${char.codePointAt(0)!.toString(16)} `)}"`;

function roomDetails(room: Room, catalog: CatalogItem[]) {
  const label = (code: string) => catalog.find((item) => item.code === code)?.label;
  const color = room.color === "wunschfarbe" ? `Wunschfarbe ${room.customHex}` : label(room.color);
  return [
    [color && `Farbe ${color}`, label(room.height) && `Abhängehöhe ${label(room.height)}`, `Raumhöhe ${room.heightCm} cm`].filter(Boolean).join(", "),
    ...(room.estimated ? ["Masse geschätzt, vor der Bestellung vor Ort zu messen"] : []),
  ];
}

/** Zeilen mit «-» am Anfang werden zu Aufzählungen. */
function Description({ text }: { text: string }) {
  return text.split("\n").filter((line) => line.trim()).map((line, index) => /^\s*[-•]/.test(line)
    ? <span key={index} className="ml-4 block pl-3 -indent-3 sm:ml-8">• {line.replace(/^\s*[-•]\s*/, "")}</span>
    : <span key={index} className="block">{line}</span>);
}

type OfferProject = { title: string; config: ProjectConfig; released_at: string | null; updated_at: string; offer_number: string | null };

/** Offerte als Geschäftsbrief. Seitenzahl, Kurztitel und Fusszeile stehen beim Drucken im Seitenrand. */
export function OfferDocument({ project, basis, terms, logo }: { project: OfferProject; basis: PriceBasis; terms: OfferTerms; logo: Branding }) {
  const { contact, site, rooms } = project.config;
  const { settings, catalog } = basis;
  const calculation = calculate(project.config, basis, terms);
  const released = project.released_at;
  const name = `${contact.firstName} ${contact.lastName}`.trim();
  const town = `${site.zip} ${site.city}`.trim();
  const heading = released ? `Offerte ${project.offer_number ?? ""}`.trim() : "Richtofferte";
  const signatory = settings.offer_signatory.split("\n")[0].trim();
  const discounted = calculation.sections.some((section) => section.lines.some((line) => line.discount > 0));
  const facts = [
    ["Datum", formatDate(released ?? project.updated_at)],
    ["Ihr Ansprechpartner", signatory],
    ["Gültig bis", released && settings.offer_valid_days > 0 && formatDate(addDays(released, settings.offer_valid_days))],
    ["MWST-Nr.", settings.vat_number],
    ["Objekt", [site.street, town].filter(Boolean).join(", ")],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));
  const footer = settings.offer_footer || [settings.company_name, settings.company_phone, settings.company_email].filter(Boolean).join("   ");
  const wide = "max-sm:hidden print:table-cell";
  const columns = discounted ? 6 : 5;
  // Fortlaufend über alle Räume nummeriert.
  const starts = calculation.sections.map((_, index) => calculation.sections.slice(0, index).reduce((count, section) => count + section.lines.length, 0));

  return (
    <article className="rounded-2xl bg-white px-4 py-6 font-offer text-[0.9rem] leading-snug sm:p-12 print:rounded-none print:p-0 print:text-[9.5pt]">
      <style>{`@media print { @page { @top-left { content: ${cssText(heading)}; font: bold 9pt Arial, sans-serif; vertical-align: bottom; padding-bottom: 2mm; } @bottom-center { content: ${footer.split("\n").map(cssText).join(' "\\a " ')}; white-space: pre-wrap; width: 100%; text-align: center; font: 7pt/1.5 Arial, sans-serif; } } @page :first { @top-left { content: none; } } }`}</style>

      <header className="flex justify-end">
        <div className="w-60 print:w-[58mm]">
          <Logo logo={logo} onWhite className="h-auto max-h-20 w-auto max-w-full object-contain object-left print:max-h-[17mm]" />
          <address className="mt-3 not-italic">
            <strong className="block">{settings.company_name}</strong>
            {settings.company_tagline && <span className="block">{settings.company_tagline}</span>}
            <span className="whitespace-pre-line">{settings.company_address}</span>
          </address>
        </div>
      </header>
      <address className="mt-4 min-h-20 not-italic wrap-anywhere">
        {[name, site.street, town].filter(Boolean).map((line) => <span key={line} className="block">{line}</span>)}
      </address>

      <h1 className="mt-10 border-b border-gold pb-2 text-lg font-bold wrap-anywhere print:mt-[12mm] print:text-[11.5pt]">{heading}</h1>
      <p className="border-b border-ink/50 py-2 text-base font-bold wrap-anywhere print:text-[11pt]">{project.title}</p>
      <dl className="grid gap-x-8 gap-y-0.5 border-b border-gold py-2 sm:grid-cols-2 print:grid-cols-2">
        {facts.map(([label, value]) => <div key={label} className="grid grid-cols-[9.5rem_minmax(0,1fr)]"><dt>{label}:</dt><dd className="wrap-anywhere">{value}</dd></div>)}
      </dl>

      <p className="mt-8">Sehr geehrte Damen und Herren</p>
      {settings.offer_intro && <p className="mt-4 whitespace-pre-wrap wrap-anywhere">{settings.offer_intro}</p>}
      {!released && <p className="mt-4">Dieser Richtpreis ist unverbindlich und beruht auf den gemachten Angaben. Die verbindliche Offerte folgt nach unserer Prüfung oder einer Besichtigung vor Ort.</p>}

      {/* Auf dem Smartphone stehen Menge und Einzelpreis unter der Bezeichnung. */}
      <table className="mt-8 w-full border-collapse">
        <thead className="print:table-header-group">
          <tr className="border-b border-ink/50 *:pb-2 *:font-bold print:*:pt-2">
            <th scope="col" className="w-10 text-left">Pos.</th>
            <th scope="col" className="text-left">Beschreibung</th>
            <th scope="col" className={`pl-3 text-right ${wide}`}>Menge</th>
            <th scope="col" className={`pl-3 text-right ${wide}`}>Einzelpreis</th>
            {discounted && <th scope="col" className={`pl-3 text-right ${wide}`}>Rabatt</th>}
            <th scope="col" className="whitespace-nowrap pl-3 text-right">Preis in CHF</th>
          </tr>
        </thead>
        {calculation.sections.map((section, index) => {
          const room = rooms.find((candidate) => candidate.id === section.id);
          return (
            <tbody key={section.id}>
              {rooms.length > 1 && (
                <tr className="break-inside-avoid break-after-avoid border-b border-gold">
                  <th scope="colgroup" colSpan={columns} className="pb-2 pt-5 text-left"><h2 className="font-bold wrap-anywhere">{section.title}</h2></th>
                </tr>
              )}
              {section.lines.map((line, position) => (
                <tr key={line.code} className="break-inside-avoid border-b border-ink/40 align-top *:py-2">
                  <td>{starts[index] + position + 1}</td>
                  <td className="wrap-anywhere">
                    <strong>{line.title}</strong>
                    {line.article && <span className="block">Produktcode: {line.article}</span>}
                    {line.description && <Description text={line.description} />}
                    {room && position === 0 && roomDetails(room, catalog).map((detail) => <span key={detail} className="block">{detail}</span>)}
                    <span className="block text-muted sm:hidden print:hidden">{quantity(line)} à {twoDecimals.format(line.price)}{line.discount > 0 && `, ${percent.format(line.discount)}% Rabatt`}</span>
                  </td>
                  <td className={`whitespace-nowrap pl-3 text-right ${wide}`}>{quantity(line)}</td>
                  <td className={`whitespace-nowrap pl-3 text-right ${wide}`}>{twoDecimals.format(line.price)}</td>
                  {discounted && <td className={`whitespace-nowrap pl-3 text-right ${wide}`}>{line.discount > 0 && `${percent.format(line.discount)}%`}</td>}
                  <td className="whitespace-nowrap pl-3 text-right">{amount(line.amount)}</td>
                </tr>
              ))}
            </tbody>
          );
        })}
      </table>

      <dl className="break-inside-avoid sm:pl-10 print:pl-10 *:flex *:justify-between *:gap-4 *:py-1.5">
        {calculation.showsSubtotal && <div className="font-bold"><dt>Zwischentotal</dt><dd>{amount(calculation.net)}</dd></div>}
        {calculation.cashDiscount > 0 && <div><dt>Skonto {percent.format(calculation.cashDiscountRate)}%</dt><dd>{amount(-calculation.cashDiscount)}</dd></div>}
        <div className={`font-bold ${calculation.showsSubtotal ? "border-t border-gold" : ""}`}><dt>Total</dt><dd>{amount(calculation.taxable)}</dd></div>
        <div><dt>Zzgl. MWST {twoDecimals.format(calculation.vatRate)}%</dt><dd>{amount(calculation.vat)}</dd></div>
        {calculation.rounding !== 0 && <div className="border-t border-ink/40"><dt>Rundungsdifferenz</dt><dd>{amount(calculation.rounding)}</dd></div>}
        <div className="border-b-4 border-t border-double border-b-gold border-t-ink/40 font-bold"><dt>Betrag inkl. MWST</dt><dd className="whitespace-nowrap">CHF {amount(calculation.total)}</dd></div>
      </dl>

      {contact.note && <p className="mt-6 whitespace-pre-wrap wrap-anywhere"><strong>Ihre Bemerkung:</strong> {contact.note}</p>}
      <div className="mt-8 break-inside-avoid">
        {settings.offer_closing && <p className="whitespace-pre-wrap wrap-anywhere">{settings.offer_closing}</p>}
        <p className="mt-4">Freundliche Grüsse</p>
        <p className="mt-4 whitespace-pre-line wrap-anywhere">{(released && settings.offer_signatory) || settings.company_name}</p>
      </div>
      <footer className="mt-12 whitespace-pre-line border-t border-line pt-4 text-center text-xs text-muted wrap-anywhere print:hidden">{footer}</footer>
    </article>
  );
}
