import Image from "next/image";
import Link from "next/link";
import standard from "@/assets/logo.png";
import gold from "@/assets/logo-gold.png";
import { getBranding, type Branding } from "@/lib/data";

/** Das hochgeladene Logo oder das mitgelieferte, auf Weiss in Gold. */
export function Logo({ logo, alt = "Logo", className, onWhite = false }: { logo: Branding; alt?: string; className?: string; onWhite?: boolean }) {
  // Hochgeladene Logos sind bereits auf Bildschirmgrösse verkleinert, darum ohne Bildoptimierung.
  return logo
    ? <Image src={logo.url} width={logo.width} height={logo.height} alt={alt} loading="eager" unoptimized className={className} />
    : <Image src={onWhite ? gold : standard} alt={alt} loading="eager" className={className} />;
}

/** Logo der Firma als Link zur Startseite. */
export async function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} aria-label="Konfigurator, Startseite" className="flex min-h-11 shrink-0 items-center gap-3">
      <Logo logo={await getBranding()} alt="" className="h-11 w-auto max-w-56 object-contain object-left" />
      <span className="hidden border-l border-ink/40 pl-3 font-semibold tracking-tight lg:inline">Konfigurator</span>
    </Link>
  );
}
