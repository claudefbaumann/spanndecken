import Link from "next/link";
import { Brand } from "@/components/brand";
import { Demo } from "@/components/demo";
import { buttonClass } from "@/components/ui/controls-class";

export default function Home() {
  return (
    <>
      <header className="bg-gold">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Brand />
          <Link href="/anmelden" className="flex min-h-11 items-center rounded-lg px-4 text-[0.95rem] font-medium hover:bg-gold-hover">Anmelden</Link>
        </div>
      </header>
      <main id="inhalt" className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-8 sm:px-6 lg:grid-cols-[5fr_7fr] lg:py-14">
        <div>
          <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">Deine Spanndecke planen und den Richtpreis sofort sehen</h1>
          <p className="mt-5 max-w-prose text-lg text-muted">Erfasse Raum, Oberfläche und Licht. Das 3D-Modell und die Kalkulation passen sich mit jeder Eingabe an.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/registrieren" className={buttonClass("primary")}>Konto erstellen</Link>
            <Link href="/anmelden" className={buttonClass("secondary")}>Anmelden</Link>
          </div>
        </div>
        <Demo />
      </main>
    </>
  );
}
