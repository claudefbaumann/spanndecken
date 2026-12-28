import type { Metadata } from "next";
import { LogoEditor } from "@/components/admin/logo-editor";
import { SettingsForm } from "@/components/admin/settings-form";
import { Logo } from "@/components/brand";
import { Notice } from "@/components/ui/controls";
import { getBranding, getPriceBasis, requireAdmin } from "@/lib/data";
import { mailConfig, photoMeasurementEnabled } from "@/lib/env";

export const metadata: Metadata = { title: "Einstellungen" };

export default async function Page() {
  await requireAdmin();
  const [{ settings }, logo] = await Promise.all([getPriceBasis(), getBranding()]);
  const mailEnabled = mailConfig() !== null;
  return (
    <div className="space-y-10">
      <LogoEditor custom={logo !== null}>
        <div className="flex justify-center bg-white px-6 py-8"><Logo logo={logo} alt="Aktuelles Logo" className="h-auto max-h-40 w-auto max-w-[min(16rem,100%)] object-contain" /></div>
        <div className="flex items-center gap-3 bg-gold px-4 py-2 text-sm"><Logo logo={logo} alt="" className="h-9 w-auto max-w-40 object-contain object-left" /><span className="ml-auto">So steht es in der Kopfzeile</span></div>
      </LogoEditor>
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
