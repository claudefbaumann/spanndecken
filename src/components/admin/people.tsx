"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { setRole } from "@/actions/admin";
import { ConfirmButton } from "@/components/ui/confirm";
import { inputClass } from "@/components/ui/controls-class";

export type Person = { id: string; email: string; full_name: string; role: "user" | "admin"; self: boolean };

export function People({ people }: { people: Person[] }) {
  const [query, setQuery] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const admins = people.filter((person) => person.role === "admin");
  const others = people.filter((person) => person.role !== "admin");
  const found = others.filter((person) => words.every((word) => `${person.full_name} ${person.email}`.toLowerCase().includes(word)));
  return (
    <div className="space-y-10">
      <section aria-label="Administratoren">
        <h2 className="text-xl font-semibold tracking-tight">Administratoren</h2>
        <p className="text-sm text-muted">Verwalten Preise, Offerten, Projekte und Benutzer.</p>
        <List people={admins} />
      </section>
      <section aria-label="Registrierte">
        <h2 className="text-xl font-semibold tracking-tight">Registrierte</h2>
        <p className="text-sm text-muted">Sehen nur ihre eigenen Projekte. Neue Administratoren wählst du aus dieser Liste.</p>
        {others.length > 0 && (
          <label className="relative mt-3 block max-w-md">
            <span className="sr-only">Registrierte suchen</span>
            <Search size={18} aria-hidden className="absolute left-3 top-3.5 text-muted" />
            <input type="search" className={`${inputClass} pl-10`} placeholder="Name oder E-Mail" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
        )}
        {found.length > 0 ? <List people={found} /> : <p className="mt-3 text-muted">{others.length === 0 ? "Noch keine weiteren Registrierten." : "Niemand gefunden."}</p>}
      </section>
    </div>
  );
}

function List({ people }: { people: Person[] }) {
  return (
    <ul className="mt-3 divide-y divide-line rounded-2xl bg-surface">
      {people.map((person) => {
        const admin = person.role === "admin";
        const name = person.full_name || person.email;
        return (
          <li key={person.id} className="flex flex-wrap items-center gap-4 px-4 py-3 sm:px-6">
            <div className="min-w-0 flex-1 basis-60">
              <p className="truncate font-medium">{name}{person.self && <span className="font-normal text-muted"> (du)</span>}</p>
              <p className="truncate text-sm text-muted">{person.email}</p>
            </div>
            <ConfirmButton title={admin ? "Admin-Rolle entziehen?" : "Zum Admin machen?"} confirmLabel={admin ? "Entziehen" : "Zum Admin machen"} danger={admin}
              text={admin ? `${name} sieht danach nur noch eigene Projekte.` : `${name} kann danach alle Projekte, Preise und Benutzer verwalten.`}
              action={() => setRole(person.id, admin ? "user" : "admin")}>
              {admin ? "Rolle entziehen" : "Zum Admin machen"}
            </ConfirmButton>
          </li>
        );
      })}
    </ul>
  );
}
