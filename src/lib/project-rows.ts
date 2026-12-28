import "server-only";
import type { ProjectRow } from "@/components/project-list";
import { getPriceBasis, listProjects } from "@/lib/data";
import { calculate } from "@/lib/domain/pricing";

export async function projectRows(scope: "own" | "all"): Promise<ProjectRow[]> {
  const [projects, basis] = await Promise.all([listProjects(scope), getPriceBasis()]);
  return projects.map(({ config, ...project }) => ({
    id: project.id,
    title: project.title,
    status: project.status,
    changed: new Date(project.updated_at).toLocaleDateString("de-CH", { timeZone: "Europe/Zurich" }),
    place: `${config.site.zip} ${config.site.city}`.trim(),
    customer: `${config.contact.firstName} ${config.contact.lastName}`.trim(),
    rooms: config.rooms.length,
    total: calculate(config, project.price_snapshot ?? basis).total,
    owner: scope === "all" ? project.owner?.full_name || project.owner?.email : undefined,
  }));
}
