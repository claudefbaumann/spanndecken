"use client";

import { useActionState } from "react";
import type { FormState } from "@/actions/auth";
import { Button, Notice, TextField } from "./ui/controls";

export function NameForm({ action, name }: { action: (state: FormState, form: FormData) => Promise<FormState>; name: string }) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" });
  return (
    <form action={formAction} className="space-y-4" noValidate>
      <TextField name="name" label="Vor- und Nachname" autoComplete="name" required defaultValue={state.values?.name ?? name} error={state.errors?.name} />
      <Button type="submit" disabled={pending}>Speichern</Button>
      {state.message && <Notice tone={state.status === "error" ? "danger" : "success"}>{state.message}</Notice>}
    </form>
  );
}
