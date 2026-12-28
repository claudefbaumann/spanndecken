import { formatFrancs, formatNumber, formatRappen, type Calculation } from "@/lib/domain/pricing";
import { unitLabels } from "@/lib/domain/types";

export function PriceTable({ calculation }: { calculation: Calculation }) {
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
          <table className="mt-2 w-full border-collapse text-sm tabular-nums">
            <thead className="text-left text-muted">
              <tr className="border-b border-line">
                <th scope="col" className="py-1.5 pr-2 font-normal">Position</th>
                <th scope="col" className="py-1.5 pr-2 text-right font-normal">Menge</th>
                <th scope="col" className="py-1.5 pr-2 text-right font-normal max-sm:hidden print:table-cell">Ansatz</th>
                <th scope="col" className="py-1.5 text-right font-normal">Betrag</th>
              </tr>
            </thead>
            <tbody>
              {section.lines.map((line) => (
                <tr key={line.code} className="border-b border-line/70 align-top">
                  <td className="py-1.5 pr-2">{line.label}</td>
                  <td className="whitespace-nowrap py-1.5 pr-2 text-right">
                    {line.unit === "pauschal" ? "pauschal" : `${formatNumber(line.quantity)} ${unitLabels[line.unit]}`}
                  </td>
                  <td className="whitespace-nowrap py-1.5 pr-2 text-right max-sm:hidden print:table-cell">{formatFrancs(line.price)}</td>
                  <td className="whitespace-nowrap py-1.5 text-right">{formatRappen(line.amount)}</td>
                </tr>
              ))}
              <tr>
                <th scope="row" colSpan={2} className="py-1.5 text-left font-medium">Zwischentotal</th>
                <td className="max-sm:hidden print:table-cell" />
                <td className="whitespace-nowrap py-1.5 text-right font-medium">{formatRappen(section.subtotal)}</td>
              </tr>
            </tbody>
          </table>
        </section>
      ))}
      <dl className="ml-auto max-w-xs space-y-1 break-inside-avoid border-t-2 border-ink pt-3 tabular-nums">
        <div className="flex justify-between"><dt>Total ohne MWST</dt><dd>{formatRappen(calculation.net)}</dd></div>
        <div className="flex justify-between text-muted"><dt>MWST {formatNumber(calculation.vatRate)} %, gerundet</dt><dd>{formatRappen(calculation.vat)}</dd></div>
        <div className="flex justify-between text-lg font-semibold"><dt>Total inkl. MWST</dt><dd>{formatRappen(calculation.total)}</dd></div>
      </dl>
    </div>
  );
}
