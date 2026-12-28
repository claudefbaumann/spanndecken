import type { Metadata } from "next";
import { CatalogEditor } from "@/components/admin/catalog-editor";
import { getPriceBasis, requireAdmin } from "@/lib/data";

export const metadata: Metadata = { title: "Katalog und Preise" };

export default async function Page() {
  await requireAdmin();
  const { catalog } = await getPriceBasis();
  return <CatalogEditor catalog={catalog} />;
}
