"use client";

import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { releaseOffer, saveOfferPrices, sendOfferMail } from "@/actions/admin";
import { changeStatus } from "@/actions/projects";
import { PriceTable } from "@/components/price-table";
import { ConfirmButton } from "@/components/ui/confirm";
import { Button, Notice, parseNumber, PriceInput } from "@/components/ui/controls";
import { buttonClass } from "@/components/ui/controls-class";
import { calculate, formatFrancs, formatRappen, withOverrides } from "@/lib/domain/pricing";
import type { PriceBasis, PriceOverrides, ProjectConfig, ProjectStatus } from "@/lib/domain/types";

type Props = {
  project: { id: string; version: number; status: ProjectStatus; config: ProjectConfig; overrides: PriceOverrides };
  /** Während der Prüfung der aktuelle Katalog ohne Anpassungen, danach die abgelegten Preise. */
  basis: PriceBasis;
  /** Total, das der Kunde zuletzt gesehen hat. */
  seenTotal: number | null;
  mail: { enabled: boolean; sentOn: string | null };
};

export function OfferReview({ project, basis, seenTotal, mail }: Props) {
  const reviewing = project.status === "angefragt";
  const to = (status: ProjectStatus) => () => changeStatus(project.id, status);
  if (reviewing) return <Editor project={project} basis={basis} seenTotal={seenTotal} mail={mail} />;
  const calculation = calculate(project.config, basis);
  return (
    <section className="min-w-0 rounded-2xl bg-surface p-4 sm:p-7" aria-label="Offerte">
      <div className="mb-5 space-y-3">
        <Notice tone={project.status === "abgelehnt" ? "notice" : "success"}>
          {project.status === "abgelehnt" ? "Diese Offerte ist abgelehnt. Nimm sie wieder auf, um sie nochmals zu prüfen."
            : "Die Preise sind mit der Offerte abgelegt. Änderungen im Katalog haben keinen Einfluss mehr darauf."}
        </Notice>
        {project.status === "offeriert" && (mail.sentOn
          ? <p className="text-sm text-muted">Der Kunde wurde am {mail.sentOn} per E-Mail informiert.</p>
          : (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm">Der Kunde wurde noch nicht per E-Mail informiert.</p>
              {mail.enabled && <ConfirmButton title="E-Mail senden?" confirmLabel="Senden" action={() => sendOfferMail(project.id)} text="Der Kunde erhält einen Link zu seiner Offerte.">E-Mail senden</ConfirmButton>}
            </div>
          ))}
      </div>
      <PriceTable calculation={calculation} />
      <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-5">
        <Link href={`/projekte/${project.id}/offerte`} className={buttonClass("secondary")}>Offerte ansehen und drucken</Link>
        {project.status === "offeriert" && (
          <>
            <ConfirmButton title="Als angenommen erfassen?" text="Der Kunde sieht danach den Status «Angenommen»." confirmLabel="Als angenommen erfassen" action={to("angenommen")}>Angenommen</ConfirmButton>
            <ConfirmButton title="Als abgelehnt erfassen?" text="Der Kunde sieht danach den Status «Abgelehnt»." confirmLabel="Als abgelehnt erfassen" action={to("abgelehnt")}>Abgelehnt</ConfirmButton>
            <ConfirmButton title="Freigabe zurücknehmen?" confirmLabel="Zurücknehmen" action={to("angefragt")}
              text="Die Offerte ist danach wieder in Prüfung und rechnet mit den aktuellen Preisen. Der Kunde sieht bis zur neuen Freigabe die bisherigen Preise.">Freigabe zurücknehmen</ConfirmButton>
          </>
        )}
        {project.status === "angenommen" && (
          <ConfirmButton title="Annahme zurücknehmen?" text="Die Offerte ist danach wieder freigegeben, mit unveränderten Preisen." confirmLabel="Zurücknehmen" action={to("offeriert")}>Annahme zurücknehmen</ConfirmButton>
        )}
        {project.status === "abgelehnt" && (
          <ConfirmButton title="Wieder aufnehmen?" text="Die Anfrage erscheint wieder unter «Zu prüfen» und rechnet mit den aktuellen Preisen." confirmLabel="Wieder aufnehmen" action={to("angefragt")}>Wieder aufnehmen</ConfirmButton>
        )}
      </div>
    </section>
  );
}

function Editor({ project, basis, seenTotal, mail }: Props) {
  const saved = project.overrides;
  const [drafts, setDrafts] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(saved).map(([code, price]) => [code, String(price)])));
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const byCode = useMemo(() => new Map(basis.catalog.map((item) => [item.code, item])), [basis]);

  const { overrides, invalid } = useMemo(() => {
    const overrides: PriceOverrides = {};
    let invalid = false;
    for (const [code, text] of Object.entries(drafts)) {
      const price = parseNumber(text);
      if (price === null || price < 0 || price > 1_000_000) invalid = true;
      else overrides[code] = Math.round(price * 100) / 100;
    }
    return { overrides, invalid };
  }, [drafts]);
  const calculation = useMemo(() => calculate(project.config, withOverrides(basis, overrides)), [project.config, basis, overrides]);
  const codes = Object.keys(overrides);
  const dirty = invalid || codes.length !== Object.keys(saved).length || codes.some((code) => overrides[code] !== saved[code]);
  const reset = (code: string) => setDrafts((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== code)));
  const input = { id: project.id, version: project.version, overrides };

  return (
    <section className="min-w-0 rounded-2xl bg-surface p-4 sm:p-7" aria-label="Offerte">
      <div className="mb-5 space-y-3">
        <p className="text-sm text-muted">Hier gelten die aktuellen Preise aus dem Katalog. Passt du einen Ansatz an, gilt er in allen Räumen, aber nur für diese Offerte.</p>
        {seenTotal !== null && seenTotal !== calculation.total && <Notice>Der Kunde sieht zurzeit {formatRappen(seenTotal)}. Mit der Freigabe gilt {formatRappen(calculation.total)}.</Notice>}
        {calculation.usesPlaceholders && <Notice>Einige Ansätze sind noch Platzhalter und keine echten Preise.</Notice>}
      </div>
      <PriceTable calculation={calculation} editPrice={(line) => {
        const item = byCode.get(line.code);
        if (!item) return null;
        return (
          <div className="flex justify-end">
            <PriceInput label={`Ansatz ${item.label}`} value={drafts[line.code] ?? String(item.price)} onChange={(value) => setDrafts((current) => ({ ...current, [line.code]: value }))} />
          </div>
        );
      }} />
      {Object.keys(drafts).length > 0 && (
        <section className="mt-6">
          <h3 className="font-semibold">Nur für diese Offerte angepasst</h3>
          <ul className="mt-1 text-sm">
            {Object.keys(drafts).map((code) => {
              const item = byCode.get(code);
              return (
                <li key={code} className="flex flex-wrap items-center gap-x-3">
                  <span>{item?.label ?? code}: {code in overrides ? formatFrancs(overrides[code]) : "ungültiger Ansatz"}{item && ` statt ${formatFrancs(item.price)}`}</span>
                  <Button variant="ghost" className="px-2" aria-label={`${item?.label ?? code} zurücksetzen`} onClick={() => reset(code)}><RotateCcw size={16} aria-hidden /> Zurücksetzen</Button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {invalid && <div className="mt-5"><Notice tone="danger">Mindestens ein Ansatz ist keine gültige Zahl.</Notice></div>}
      {error && <div className="mt-5"><Notice tone="danger">{error}</Notice></div>}
      <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-5">
        {invalid ? <Button disabled>Offerte freigeben</Button> : (
          <ConfirmButton variant="primary" title="Offerte freigeben?" confirmLabel="Freigeben" action={() => releaseOffer({ ...input, expectedTotal: calculation.total })}
            text={`Das Total von ${formatRappen(calculation.total)} wird mit allen heutigen Preisen abgelegt. Der Kunde ${mail.enabled ? "erhält eine E-Mail und " : ""}sieht danach die Offerte in der App.${calculation.usesPlaceholders ? " Achtung: Es sind noch Platzhalterpreise enthalten." : ""}`}>
            Offerte freigeben
          </ConfirmButton>
        )}
        {dirty && (
          <Button variant="secondary" disabled={pending || invalid} onClick={() => start(async () => {
            const result = await saveOfferPrices(input);
            setError(result.ok ? undefined : result.error);
          })}>Anpassungen speichern</Button>
        )}
        <ConfirmButton title="Zur Bearbeitung zurückgeben?" confirmLabel="Zurückgeben" action={() => changeStatus(project.id, "entwurf")}
          text="Das Projekt wird wieder zum Entwurf, den der Kunde ändern und neu anfragen kann. Angepasste Ansätze gehen verloren.">Zurückgeben</ConfirmButton>
        <ConfirmButton danger title="Anfrage ablehnen?" confirmLabel="Ablehnen" action={() => changeStatus(project.id, "abgelehnt")}
          text="Der Kunde sieht danach den Status «Abgelehnt». Du kannst die Anfrage später wieder aufnehmen.">Ablehnen</ConfirmButton>
      </div>
    </section>
  );
}
