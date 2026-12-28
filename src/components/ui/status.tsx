import { statusLabels, type ProjectStatus } from "@/lib/domain/types";

const styles: Record<ProjectStatus, string> = {
  entwurf: "bg-paper text-muted ring-line",
  angefragt: "bg-notice text-notice-ink ring-transparent",
  offeriert: "bg-brand-soft text-brand ring-transparent",
  angenommen: "bg-brand text-white ring-transparent",
  abgelehnt: "bg-danger-soft text-danger ring-transparent",
};
export function StatusBadge({ status }: { status: ProjectStatus }) {
  return <span className={`inline-flex rounded-md px-2 py-0.5 text-sm font-medium ring-1 ring-inset ${styles[status]}`}>{statusLabels[status]}</span>;
}
