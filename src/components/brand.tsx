import Link from "next/link";

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex min-h-11 items-center gap-2.5 font-semibold tracking-tight">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill="var(--color-brand)" />
        <path d="M5 9h22l-5 8H10z" fill="var(--color-paper)" />
        <path d="M10 20h12" stroke="var(--color-glow)" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <span className="hidden sm:inline">Spanndecken-Konfigurator</span>
    </Link>
  );
}
