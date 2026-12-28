"use client";

import { useActionState, type ReactNode } from "react";
import type { FormState } from "@/actions/auth";
import { Button, Notice, TextField } from "./ui/controls";

type AuthField = { name: string; label: string; type?: string; autoComplete: string; hint?: string };

export function AuthForm({ action, fields, submit, hidden, footer }: {
  action: (state: FormState, form: FormData) => Promise<FormState>; fields: AuthField[]; submit: string;
  hidden?: Record<string, string>; footer?: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" });
  const done = state.status === "success" && !state.values;
  return (
    <div className="space-y-5">
      {state.message && <Notice tone={state.status === "error" ? "danger" : "success"}>{state.message}</Notice>}
      {!done && (
        <form action={formAction} className="space-y-4" noValidate>
          {Object.entries(hidden ?? {}).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
          {fields.map(({ name, ...field }) => (
            <TextField key={name} name={name} {...field} required defaultValue={state.values?.[name]} error={state.errors?.[name]} />
          ))}
          <Button type="submit" className="w-full" disabled={pending}>{pending ? "Einen Moment …" : submit}</Button>
        </form>
      )}
      {footer && <div className="text-sm text-muted">{footer}</div>}
    </div>
  );
}
