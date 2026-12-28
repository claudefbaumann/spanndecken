"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { updateSettings } from "@/actions/admin";
import logo from "@/assets/logo.png";
import { Button, Field, Notice, NumberField, TextField } from "@/components/ui/controls";
import { inputClass } from "@/components/ui/controls-class";
import type { Settings } from "@/lib/domain/types";

export function SettingsForm({ settings }: { settings: Settings }) {
  const [values, setValues] = useState(settings);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const [pending, start] = useTransition();
  const set = (patch: Partial<Settings>) => { setValues((v) => ({ ...v, ...patch })); setMessage(undefined); };
  return (
    <form className="max-w-xl space-y-10" onSubmit={(event) => {
      event.preventDefault();
      start(async () => {
        const result = await updateSettings(values);
        setMessage(result.ok ? { ok: true, text: "Gespeichert." } : { ok: false, text: result.error });
      });
    }}>
      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">Firma</h2>
        <p className="text-sm text-muted">Logo und Angaben erscheinen im Kopf jeder Offerte.</p>
        <div className="flex justify-center rounded-2xl border border-line bg-white px-6 py-8">
          <Image src={logo} alt="Logo Spanndecke Schweiz GmbH" className="h-auto w-64 max-w-full" />
        </div>
        <TextField label="Name" maxLength={120} value={values.company_name} onChange={(e) => set({ company_name: e.target.value })} />
        <Field label="Adresse">{(field) => <textarea {...field} rows={3} maxLength={300} className={`${inputClass} py-2`} value={values.company_address} onChange={(e) => set({ company_address: e.target.value })} />}</Field>
        <TextField label="Telefon" type="tel" maxLength={40} value={values.company_phone} onChange={(e) => set({ company_phone: e.target.value })} />
        <TextField label="E-Mail" type="email" maxLength={200} value={values.company_email} onChange={(e) => set({ company_email: e.target.value })} />
      </section>
      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">Kalkulation</h2>
        <NumberField label="MWST-Satz" suffix="%" decimals={2} min={0} max={30} value={values.vat_rate} onChange={(v) => v !== null && set({ vat_rate: v })} />
        <NumberField label="Mindestbetrag pro Projekt" suffix="CHF" decimals={2} min={0} max={1000000} value={values.minimum_amount} hint="Ohne MWST. 0 schaltet ihn aus." onChange={(v) => v !== null && set({ minimum_amount: v })} />
        <NumberField label="Zuschlag für hohe Räume ab" suffix="cm" min={200} max={1000} value={values.room_height_limit_cm} hint="Gilt für Räume, die höher sind als dieser Wert." onChange={(v) => v !== null && set({ room_height_limit_cm: v })} />
      </section>
      {message && <Notice tone={message.ok ? "success" : "danger"}>{message.text}</Notice>}
      <Button type="submit" disabled={pending}>Einstellungen speichern</Button>
    </form>
  );
}
