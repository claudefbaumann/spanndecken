import type { Metadata } from "next";
import Link from "next/link";
import { requestPasswordReset } from "@/actions/auth";
import { AuthForm } from "@/components/auth-form";
import { AuthPage } from "@/components/auth-page";

export const metadata: Metadata = { title: "Passwort vergessen" };

export default function Page() {
  return (
    <AuthPage title="Passwort vergessen" intro="Wir schicken dir einen Link, mit dem du ein neues Passwort setzt. Öffne ihn im selben Browser.">
      <AuthForm action={requestPasswordReset} submit="Link anfordern"
        fields={[{ name: "email", label: "E-Mail", type: "email", autoComplete: "email" }]}
        footer={<Link className="underline underline-offset-4" href="/anmelden">Zurück zur Anmeldung</Link>} />
    </AuthPage>
  );
}
