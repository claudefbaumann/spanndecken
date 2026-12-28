import type { Metadata } from "next";
import { ProjectList } from "@/components/project-list";
import { requireAdmin } from "@/lib/data";
import { projectRows } from "@/lib/project-rows";

export const metadata: Metadata = { title: "Alle Projekte" };

export default async function Page() {
  await requireAdmin();
  const rows = await projectRows("all");
  return (
    <>
      {rows.length === 500 && <p className="mb-4 text-sm text-muted">Es werden die 500 zuletzt geänderten Projekte gezeigt.</p>}
      <ProjectList rows={rows} admin />
    </>
  );
}
