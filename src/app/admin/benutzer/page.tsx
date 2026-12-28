import type { Metadata } from "next";
import { setRole } from "@/actions/admin";
import { ConfirmButton } from "@/components/ui/confirm";
import { requireAdmin } from "@/lib/data";

export const metadata: Metadata = { title: "Benutzer" };

export default async function Page() {
  const { supabase, user } = await requireAdmin();
  const { data, error } = await supabase.from("profiles").select("id, email, full_name, role, created_at").order("role", { ascending: false }).order("email").limit(1000);
  if (error) throw new Error("Benutzer konnten nicht geladen werden", { cause: error });
  return (
    <ul className="divide-y divide-line rounded-2xl bg-surface">
      {data.map((person) => {
        const admin = person.role === "admin";
        const name = person.full_name || person.email;
        return (
          <li key={person.id} className="flex flex-wrap items-center gap-4 px-4 py-3 sm:px-6">
            <div className="min-w-0 flex-1 basis-60">
              <p className="truncate font-medium">{name}{person.id === user.id && <span className="font-normal text-muted"> (du)</span>}</p>
              <p className="truncate text-sm text-muted">{person.email}</p>
            </div>
            <span className="text-sm">{admin ? "Admin" : "Benutzer"}</span>
            <ConfirmButton title={admin ? "Admin-Rolle entziehen?" : "Zum Admin machen?"} confirmLabel={admin ? "Entziehen" : "Zum Admin machen"} danger={admin}
              text={admin ? `${name} sieht danach nur noch eigene Projekte.` : `${name} kann danach alle Projekte, Preise und Benutzer verwalten.`}
              action={setRole.bind(null, person.id, admin ? "user" : "admin")}>
              {admin ? "Rolle entziehen" : "Zum Admin machen"}
            </ConfirmButton>
          </li>
        );
      })}
    </ul>
  );
}
