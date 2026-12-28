import type { Metadata } from "next";
import Link from "next/link";
import { signUp } from "@/actions/auth";
import { AuthForm } from "@/components/auth-form";
import { AuthPage } from "@/components/auth-page";

export const metadata: Metadata = { title: "Konto erstellen" };

export default function Page() {
  return (
    <AuthPage title="Konto erstellen" intro="Damit speicherst du deine Projekte und kannst sie jederzeit weiterbearbeiten.">
      <AuthForm action={signUp} submit="Konto erstellen"
        fields={[
          { name: "name", label: "Vor- und Nachname", autoComplete: "name" },
          { name: "email", label: "E-Mail", type: "email", autoComplete: "email" },
          { name: "password", label: "Passwort", type: "password", autoComplete: "new-password", hint: "Mindestens 10 Zeichen. Ein kurzer Satz ist sicherer als ein kompliziertes Wort." },
        ]}
        footer={<>Schon registriert? <Link className="underline underline-offset-4" href="/anmelden">Anmelden</Link></>} />
    </AuthPage>
  );
}
