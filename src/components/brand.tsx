import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/logo.png";
import mark from "@/assets/zeichen.png";

/** Logo der Firma. Auf schmalen Bildschirmen steht in der Kopfzeile nur das «S» daraus. */
export function Brand({ href = "/", compact }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} aria-label="Spanndecke Schweiz GmbH, Konfigurator" className="flex min-h-11 shrink-0 items-center gap-3">
      {compact && <Image src={mark} alt="" loading="eager" className="h-8 w-auto sm:hidden" />}
      <Image src={logo} alt="" loading="eager" className={`h-11 w-auto ${compact ? "max-sm:hidden" : ""}`} />
      <span className="hidden border-l border-ink/40 pl-3 font-semibold tracking-tight lg:inline">Konfigurator</span>
    </Link>
  );
}
