import type { ReactNode } from "react";
import { formatFrancs, formatNumber, formatRappen, type Calculation, type PriceLine } from "@/lib/domain/pricing";
import { unitLabels } from "@/lib/domain/types";

const quantity = (line: PriceLine) => (line.unit === "pauschal" ? `${line.quantity === 1 ? "" : `${formatNumber(line.quantity)} × `}pauschal` : `${formatNumber(line.quantity)} ${unitLabels[line.unit]}`);

/** Mit `editPrice` ersetzt ein Eingabefeld den Ansatz; auf schmalen Bildschirmen steht die Menge dann bei der Position. */
export function PriceTable({ calculation, editPrice }: { calculation: Calculation; editPrice?: (line: PriceLine) => ReactNode }) {
  const priceColumn = editPrice ? "" : "max-sm:hidden print:table-cell";
  const quantityColumn = editPrice ? "max-sm:hidden" : "";
  return (
    <div className="space-y-6">
      {calculation.sections.map((section) => (
        <section key={section.id} className="break-inside-avoid">
          <h3 className="font-semibold">
            {section.title}
            {section.metrics && (
              <span className="ml-2 text-sm font-normal text-muted">
                {formatNumber(section.metrics.area)} m², Umfang {formatNumber(section.metrics.perimeter)} m
              </span>
            )}
          </h3>
          <table className="mt-2 w-full border-collapse text-sm">
            <thead className="text-left text-muted">
              <tr className="border-b border-line">
                <th scope="col" className="py-1.5 pr-2 font-normal">Position</th>
                <th scope="col" className={`py-1.5 pr-2 text-right font-normal ${quantityColumn}`}>Menge</th>
                <th scope="col" className={`py-1.5 pr-2 text-right font-normal ${priceColumn}`}>Ansatz</th>
                <th scope="col" className="py-1.5 text-right font-normal">Betrag</th>
              </tr>
            </thead>
            <tbody>
              {section.lines.map((line) => (
                <tr key={line.code} className={`border-b border-line/70 ${editPrice ? "align-middle" : "align-top"}`}>
                  <td className={`pr-2 ${editPrice ? "py-2.5 wrap-anywhere hyphens-auto" : "py-1.5"}`}>{line.label}{line.discount > 0 && <span className="block text-muted">{formatNumber(line.discount)} % Rabatt</span>}{editPrice && <span className="block text-muted sm:hidden">{quantity(line)}</span>}</td>
                  <td className={`whitespace-nowrap py-1.5 pr-2 text-right ${quantityColumn}`}>{quantity(line)}</td>
                  <td className={`whitespace-nowrap py-1.5 pr-2 text-right ${priceColumn}`}>{editPrice?.(line) ?? formatFrancs(line.price)}</td>
                  <td className="whitespace-nowrap py-1.5 text-right">{formatRappen(line.amount)}</td>
                </tr>
              ))}
              <tr>
                <th scope="row" className="py-1.5 text-left font-medium">Zwischentotal</th>
                <td className={quantityColumn} />
                <td className={priceColumn} />
                <td className="whitespace-nowrap py-1.5 text-right font-medium">{formatRappen(section.subtotal)}</td>
              </tr>
            </tbody>
          </table>
        </section>
      ))}
      <dl className="ml-auto max-w-xs space-y-1 break-inside-avoid border-t-2 border-ink pt-3">
        {calculation.showsSubtotal && <div className="flex justify-between"><dt>Zwischentotal</dt><dd>{formatRappen(calculation.net)}</dd></div>}
        {calculation.cashDiscount > 0 && <div className="flex justify-between"><dt>Skonto {formatNumber(calculation.cashDiscountRate)} %</dt><dd>{formatRappen(-calculation.cashDiscount)}</dd></div>}
        <div className="flex justify-between"><dt>Total ohne MWST</dt><dd>{formatRappen(calculation.taxable)}</dd></div>
        <div className="flex justify-between text-muted"><dt>MWST {formatNumber(calculation.vatRate)} %</dt><dd>{formatRappen(calculation.vat)}</dd></div>
        {calculation.rounding !== 0 && <div className="flex justify-between text-muted"><dt>Rundungsdifferenz</dt><dd>{formatRappen(calculation.rounding)}</dd></div>}
        <div className="flex justify-between text-lg font-semibold"><dt>Total inkl. MWST</dt><dd>{formatRappen(calculation.total)}</dd></div>
      </dl>
    </div>
  );
}
