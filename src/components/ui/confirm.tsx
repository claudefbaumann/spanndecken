"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import type { Result } from "@/actions/projects";
import { Button, Notice } from "./controls";

export function ConfirmButton({ children, title, text, confirmLabel, action, onDone, variant = "secondary", danger, className, label }: {
  children: ReactNode; title: string; text: string; confirmLabel: string; action: () => Promise<Result>; onDone?: () => void;
  variant?: "primary" | "secondary" | "ghost"; danger?: boolean; className?: string; label?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <>
      <Button variant={variant} className={className} aria-label={label} onClick={() => { setError(undefined); dialog.current?.showModal(); }}>{children}</Button>
      <dialog ref={dialog} aria-label={title} className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl bg-surface p-6 text-left text-ink">
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="mt-2 text-muted">{text}</p>
        {error && <div className="mt-4"><Notice tone="danger">{error}</Notice></div>}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => dialog.current?.close()}>Abbrechen</Button>
          <Button variant={danger ? "danger" : "primary"} disabled={pending} onClick={() => start(async () => {
            const result = await action();
            if (!result.ok) return setError(result.error);
            dialog.current?.close();
            onDone?.();
          })}>{pending ? "Einen Moment …" : confirmLabel}</Button>
        </div>
      </dialog>
    </>
  );
}
