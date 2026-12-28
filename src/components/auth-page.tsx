import type { ReactNode } from "react";
import { Brand } from "./brand";

export function AuthPage({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-gold px-4 py-3 sm:px-6"><Brand /></header>
      <main id="inhalt" className="mx-auto w-full max-w-md flex-1 px-4 py-8 sm:py-16">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {intro && <p className="mt-2 text-muted">{intro}</p>}
        <div className="mt-8">{children}</div>
      </main>
    </div>
  );
}
