import "server-only";
import type { ProjectRow } from "@/components/project-list";
import { basisFor, getPriceBasis, listProjects, requireUser, termsFor } from "@/lib/data";
import { calculate } from "@/lib/domain/pricing";
import type { ProjectStatus } from "@/lib/domain/types";
import { formatDate } from "@/lib/format";

export async function projectRows(scope: "own" | "all", statuses?: ProjectStatus[]): Promise<ProjectRow[]> {
  const [projects, basis, { user }] = await Promise.all([listProjects(scope, statuses), getPriceBasis(), requireUser()]);
  return projects.map(({ config, ...project }) => ({
    id: project.id,
    title: project.title,
    status: project.status,
    changed: formatDate(project.updated_at),
    place: `${config.site.zip} ${config.site.city}`.trim(),
    customer: `${config.contact.firstName} ${config.contact.lastName}`.trim(),
    rooms: config.rooms.length,
    total: calculate(config, basisFor(project, basis, user.isAdmin), termsFor(project, user.isAdmin)).total,
    requestedAt: project.requested_at,
    releasedAt: project.released_at,
    owner: scope === "all" ? project.owner?.full_name || project.owner?.email : undefined,
  }));
}
