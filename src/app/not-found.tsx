import Link from "next/link";
import { buttonClass } from "@/components/ui/controls-class";

export default function NotFound() {
  return (
    <main id="inhalt" className="mx-auto max-w-md px-4 py-24">
      <h1 className="text-3xl font-semibold tracking-tight">Nicht gefunden</h1>
      <p className="mt-2 text-muted">Diese Seite gibt es nicht, oder du hast keinen Zugriff darauf.</p>
      <Link href="/projekte" className={buttonClass("primary", "mt-6")}>Zu den Projekten</Link>
    </main>
  );
}
