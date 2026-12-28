import type { Metadata } from "next";
import { setPassword } from "@/actions/auth";
import { AuthForm } from "@/components/auth-form";
import { AuthPage } from "@/components/auth-page";
import { requireUser } from "@/lib/data";

export const metadata: Metadata = { title: "Neues Passwort" };

export default async function Page() {
  await requireUser();
  return (
    <AuthPage title="Neues Passwort setzen">
      <AuthForm action={setPassword} submit="Passwort speichern"
        fields={[{ name: "password", label: "Neues Passwort", type: "password", autoComplete: "new-password", hint: "Mindestens 10 Zeichen" }]} />
    </AuthPage>
  );
}
