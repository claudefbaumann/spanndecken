import type { Metadata } from "next";
import { AppHeader } from "@/components/app-header";
import { Configurator } from "@/components/configurator/configurator";
import { photoMeasurementEnabled } from "@/lib/env";
import { getProject, getProjectFiles } from "@/lib/data";

export const metadata: Metadata = { title: "Projekt" };

export default async function Page({ params }: PageProps<"/projekte/[id]">) {
  const { id } = await params;
  const { project, basis, terms, user } = await getProject(id);
  const files = await getProjectFiles(project.id);
  return (
    <>
      <AppHeader isAdmin={user.isAdmin} />
      <Configurator key={`${project.id}-${project.version}`} isAdmin={user.isAdmin} basis={basis} terms={terms} initialFiles={files} photoMeasurement={photoMeasurementEnabled()}
        project={{ id: project.id, title: project.title, status: project.status, version: project.version, config: project.config, released: project.released_at !== null }} />
    </>
  );
}
