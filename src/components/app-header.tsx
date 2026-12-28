import Link from "next/link";
import { signOut } from "@/actions/auth";
import { Brand } from "./brand";

export function AppHeader({ isAdmin }: { isAdmin: boolean }) {
  const link = "flex min-h-11 items-center rounded-lg px-1 min-[360px]:px-2 sm:px-3 text-[0.95rem] hover:bg-gold-hover";
  return (
    <header className="bg-gold print:hidden">
      <div className="mx-auto flex max-w-[100rem] items-center px-4 pt-2 max-sm:flex-wrap sm:gap-6 sm:px-6 sm:pb-2">
        <Brand href="/projekte" />
        <nav aria-label="Hauptnavigation" className="flex flex-1 items-center max-sm:-mx-1 max-sm:basis-full min-[360px]:max-sm:-mx-2">
          <Link href="/projekte" className={link}>Meine Projekte</Link>
          {isAdmin && <Link href="/admin" className={link}>Verwaltung</Link>}
          <Link href="/hilfe" className={link}>Hilfe</Link>
          <Link href="/konto" className={`${link} ml-auto`}>Konto</Link>
          <form action={signOut} className="max-sm:hidden"><button className={`${link} font-medium`}>Abmelden</button></form>
        </nav>
      </div>
    </header>
  );
}
