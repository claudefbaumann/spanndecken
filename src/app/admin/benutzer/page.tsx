import type { Metadata } from "next";
import { People } from "@/components/admin/people";
import { requireAdmin } from "@/lib/data";

export const metadata: Metadata = { title: "Benutzer" };

export default async function Page() {
  const { supabase, user } = await requireAdmin();
  const { data, error } = await supabase.from("profiles").select("id, email, full_name, role").order("role", { ascending: false }).order("email").limit(1000);
  if (error) throw new Error("Benutzer konnten nicht geladen werden", { cause: error });
  return <People people={data.map((person) => ({ ...person, self: person.id === user.id }))} />;
}
