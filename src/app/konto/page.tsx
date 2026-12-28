import type { Metadata } from "next";
import Link from "next/link";
import { signOut, updateName } from "@/actions/auth";
import { AppHeader } from "@/components/app-header";
import { buttonClass } from "@/components/ui/controls-class";
import { NameForm } from "@/components/name-form";
import { requireUser } from "@/lib/data";

export const metadata: Metadata = { title: "Konto" };

export default async function Page() {
  const { user } = await requireUser();
  return (
    <>
      <AppHeader isAdmin={user.isAdmin} />
      <main id="inhalt" className="mx-auto max-w-md px-4 py-10">
        <h1 className="text-3xl font-semibold tracking-tight">Konto</h1>
        <p className="mt-2 text-muted">Angemeldet als {user.email}</p>
        <div className="mt-8"><NameForm action={updateName} name={user.name} /></div>
        <p className="mt-8 border-t border-line pt-6 text-sm">
          <Link href="/passwort-vergessen" className="underline underline-offset-4">Passwort ändern</Link>
        </p>
        <form action={signOut} className="mt-6 sm:hidden"><button className={buttonClass("secondary")}>Abmelden</button></form>
      </main>
    </>
  );
}
