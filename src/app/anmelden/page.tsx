import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { signIn } from "@/actions/auth";
import { AuthForm } from "@/components/auth-form";
import { AuthPage } from "@/components/auth-page";
import { Notice } from "@/components/ui/controls";
import { safePath } from "@/lib/routes";

export const metadata: Metadata = { title: "Anmelden" };

const link = "font-medium underline underline-offset-4";

const notices: Record<string, ReactNode> = {
  bestaetigt: "Falls der Link gültig war, ist deine E-Mail-Adresse jetzt bestätigt. Melde dich an.",
  "link-ungueltig": (
    <>
      Dieser Link wurde schon verwendet oder ist abgelaufen. Oft ist deine Adresse bereits bestätigt: Versuche zuerst, dich anzumelden.
      Klappt das nicht, <Link className={link} href="/bestaetigung">fordere einen neuen Link an</Link>.
    </>
  ),
  "passwortlink-ungueltig": (
    <>
      Dieser Link wurde schon verwendet oder ist abgelaufen. <Link className={link} href="/passwort-vergessen">Fordere einen neuen Link an</Link>.
    </>
  ),
};

export default async function Page({ searchParams }: PageProps<"/anmelden">) {
  const { weiter, hinweis } = await searchParams;
  const notice = typeof hinweis === "string" ? notices[hinweis] : undefined;
  return (
    <AuthPage title="Anmelden">
      {notice && <div className="mb-5"><Notice>{notice}</Notice></div>}
      <AuthForm action={signIn} submit="Anmelden" hidden={{ weiter: safePath(weiter) }}
        fields={[
          { name: "email", label: "E-Mail", type: "email", autoComplete: "email" },
          { name: "password", label: "Passwort", type: "password", autoComplete: "current-password" },
        ]}
        footer={
          <div className="flex flex-wrap justify-between gap-x-6 gap-y-3">
            <Link className="underline underline-offset-4" href="/passwort-vergessen">Passwort vergessen</Link>
            <Link className="underline underline-offset-4" href="/registrieren">Neues Konto erstellen</Link>
          </div>
        } />
    </AuthPage>
  );
}
