import Link from "next/link";
import { signOut } from "@/actions/auth";
import { Brand } from "./brand";
import { buttonClass } from "./ui/controls-class";

export function AppHeader({ isAdmin }: { isAdmin: boolean }) {
  const link = "flex min-h-11 items-center rounded-lg px-2.5 sm:px-3 text-[0.95rem] hover:bg-brand-soft";
  return (
    <header className="border-b border-line bg-surface print:hidden">
      <div className="mx-auto flex max-w-[100rem] items-center gap-2 px-4 py-2 sm:gap-6 sm:px-6">
        <Brand href="/projekte" />
        <nav aria-label="Hauptnavigation" className="flex flex-1 items-center">
          <Link href="/projekte" className={link}>Projekte</Link>
          {isAdmin && <Link href="/admin" className={link}>Verwaltung</Link>}
          <Link href="/konto" className={`${link} ml-auto`}>Konto</Link>
          <form action={signOut} className="max-sm:hidden"><button className={buttonClass("ghost", "px-3")}>Abmelden</button></form>
        </nav>
      </div>
    </header>
  );
}
