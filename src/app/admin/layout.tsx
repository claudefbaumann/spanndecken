import type { ReactNode } from "react";
import { AppHeader } from "@/components/app-header";
import { AdminNav } from "@/components/admin/admin-nav";
import { countOpenRequests, requireAdmin } from "@/lib/data";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { user } = await requireAdmin();
  return (
    <>
      <AppHeader isAdmin={user.isAdmin} />
      <main id="inhalt" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight">Verwaltung</h1>
        <AdminNav openRequests={await countOpenRequests()} />
        {children}
      </main>
    </>
  );
}
