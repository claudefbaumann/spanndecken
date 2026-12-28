import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings-form";
import { getPriceBasis, requireAdmin } from "@/lib/data";

export const metadata: Metadata = { title: "Einstellungen" };

export default async function Page() {
  await requireAdmin();
  const { settings } = await getPriceBasis();
  return <SettingsForm settings={settings} />;
}
