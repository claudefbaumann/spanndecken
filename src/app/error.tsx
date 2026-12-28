"use client";

import { Button } from "@/components/ui/controls";

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <main id="inhalt" className="mx-auto max-w-md px-4 py-24">
      <h1 className="text-3xl font-semibold tracking-tight">Etwas ist schiefgelaufen</h1>
      <p className="mt-2 text-muted">Deine gespeicherten Daten sind davon nicht betroffen.</p>
      <Button className="mt-6" onClick={retry}>Nochmals versuchen</Button>
    </main>
  );
}
