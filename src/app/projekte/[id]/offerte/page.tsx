import type { Metadata } from "next";
import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { OfferDocument } from "@/components/offer-document";
import { PrintButton } from "@/components/print-button";
import { buttonClass } from "@/components/ui/controls-class";
import { getBranding, getProject } from "@/lib/data";

export async function generateMetadata({ params }: PageProps<"/projekte/[id]/offerte">): Promise<Metadata> {
  const { project } = await getProject((await params).id);
  // Der Titel ist auch der Vorschlag für den Dateinamen beim Sichern als PDF.
  return { title: { absolute: `${project.released_at ? `Offerte ${project.offer_number}` : "Richtofferte"} ${project.title}` } };
}

export default async function Page({ params }: PageProps<"/projekte/[id]/offerte">) {
  const { id } = await params;
  const [{ project, basis, terms, user }, logo] = await Promise.all([getProject(id), getBranding()]);
  return (
    <>
      <AppHeader isAdmin={user.isAdmin} />
      <main id="inhalt" className="mx-auto max-w-[52rem] px-4 py-8 print:max-w-none print:p-0">
        <div className="mb-6 flex flex-wrap justify-between gap-3 print:hidden">
          <Link href={`/projekte/${project.id}`} className={buttonClass("secondary")}>Zurück zum Projekt</Link>
          <PrintButton />
        </div>
        <OfferDocument project={project} basis={basis} terms={terms} logo={logo} />
      </main>
    </>
  );
}
