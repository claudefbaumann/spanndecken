"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const links = [["/admin/anfragen", "Offertanfragen"], ["/admin", "Projekte"], ["/admin/katalog", "Katalog und Preise"], ["/admin/einstellungen", "Einstellungen"], ["/admin/benutzer", "Benutzer"]] as const;

export function AdminNav({ openRequests }: { openRequests: number }) {
  const path = usePathname();
  const nav = useRef<HTMLElement>(null);
  // Auf schmalen Bildschirmen liegt der gewählte Bereich sonst ausserhalb der Leiste.
  useEffect(() => {
    const current = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (nav.current && current) nav.current.scrollLeft = current.offsetLeft - (nav.current.clientWidth - current.offsetWidth) / 2;
  }, [path]);
  return (
    <nav ref={nav} aria-label="Verwaltung" className="tab-strip relative mb-8 mt-4 flex gap-1 overflow-x-auto border-b border-line">
      {links.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path === href || (href !== "/admin" && path.startsWith(`${href}/`)) ? "page" : undefined}
          className="flex min-h-11 shrink-0 items-center border-b-2 border-transparent px-3 text-[0.95rem] font-medium text-muted -outline-offset-2 hover:text-ink aria-[current]:border-brand aria-[current]:text-ink">
          {label}
          {href === "/admin/anfragen" && openRequests > 0 && <span className="ml-2 rounded-full bg-gold px-2 text-sm text-ink">{openRequests}<span className="sr-only"> offen</span></span>}
        </Link>
      ))}
    </nav>
  );
}
