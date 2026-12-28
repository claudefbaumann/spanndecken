import type { Metadata } from "next";
import Link from "next/link";
import { resendConfirmation } from "@/actions/auth";
import { AuthForm } from "@/components/auth-form";
import { AuthPage } from "@/components/auth-page";

export const metadata: Metadata = { title: "Neuer Bestätigungslink" };

export default function Page() {
  return (
    <AuthPage title="Neuer Bestätigungslink" intro="Wir schicken dir nochmals einen Link, mit dem du deine E-Mail-Adresse bestätigst.">
      <AuthForm action={resendConfirmation} submit="Link anfordern"
        fields={[{ name: "email", label: "E-Mail", type: "email", autoComplete: "email" }]}
        footer={<Link className="underline underline-offset-4" href="/anmelden">Zurück zur Anmeldung</Link>} />
    </AuthPage>
  );
}
