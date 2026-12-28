import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { createProject } from "@/actions/projects";
import { AppHeader } from "@/components/app-header";
import { ProjectList } from "@/components/project-list";
import { SubmitButton } from "@/components/submit-button";
import { requireUser } from "@/lib/data";
import { projectRows } from "@/lib/project-rows";

export const metadata: Metadata = { title: "Meine Projekte" };

export default async function Page() {
  const { user } = await requireUser();
  const rows = await projectRows("own");
  const create = (
    <form action={createProject}><SubmitButton><Plus size={18} aria-hidden /> Neues Projekt</SubmitButton></form>
  );
  return (
    <>
      <AppHeader isAdmin={user.isAdmin} />
      <main id="inhalt" className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        {rows.length === 0 ? (
          <div className="mx-auto max-w-lg py-16 text-center">
            <h1 className="text-3xl font-semibold tracking-tight">Deine erste Spanndecke</h1>
            <p className="mb-6 mt-3 text-muted">Raum erfassen, Oberfläche und Licht wählen, Preis und 3D-Modell sofort sehen.</p>
            <div className="flex justify-center">{create}</div>
          </div>
        ) : (
          <>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <h1 className="text-3xl font-semibold tracking-tight">Meine Projekte</h1>
              {create}
            </div>
            <ProjectList rows={rows} />
          </>
        )}
      </main>
    </>
  );
}
