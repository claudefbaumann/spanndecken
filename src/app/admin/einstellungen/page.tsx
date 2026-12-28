import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings-form";
import { Notice } from "@/components/ui/controls";
import { getPriceBasis, requireAdmin } from "@/lib/data";
import { mailConfig, photoMeasurementEnabled } from "@/lib/env";

export const metadata: Metadata = { title: "Einstellungen" };

export default async function Page() {
  await requireAdmin();
  const { settings } = await getPriceBasis();
  const mailEnabled = mailConfig() !== null;
  return (
    <div className="space-y-8">
      <SettingsForm settings={settings} />
      <section className="max-w-xl">
        <h2 className="mb-2 text-lg font-semibold">E-Mails zu Offerten</h2>
        <Notice tone={mailEnabled ? "success" : "notice"}>
          {mailEnabled
            ? "Eingeschaltet. Admins erhalten eine E-Mail bei neuen Anfragen, Kunden bei der Freigabe ihrer Offerte."
            : "Ausgeschaltet. Zum Einschalten braucht es auf Vercel die Umgebungsvariablen SMTP_HOST, SMTP_PORT, SMTP_USER und SMTP_PASSWORD."}
        </Notice>
      </section>
      <section className="max-w-xl">
        <h2 className="mb-2 text-lg font-semibold">Masse aus Plan oder Fotos</h2>
        <Notice tone={photoMeasurementEnabled() ? "success" : "notice"}>
          {photoMeasurementEnabled()
            ? "Eingeschaltet. Höchstens 10 Auswertungen pro Person und 50 insgesamt innert 24 Stunden."
            : "Ausgeschaltet und für alle Benutzer ausgeblendet. Zum Einschalten braucht es auf Vercel die Umgebungsvariable ANTHROPIC_API_KEY."}
        </Notice>
      </section>
    </div>
  );
}
