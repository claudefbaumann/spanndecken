"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { buttonClass, inputClass, type ButtonVariant } from "./controls-class";

export function Button({ variant = "primary", className = "", type = "button", ...props }: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}

type FieldProps = { label: string; hint?: string; error?: string; suffix?: string; optional?: boolean };

export function Field({ label, hint, error, suffix, optional, children }: FieldProps & {
  children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: true }) => ReactNode;
}) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      <div className="relative">
        {children({ id, "aria-describedby": note ? `${id}-note` : undefined, "aria-invalid": error ? true : undefined })}
        {suffix && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">{suffix}</span>}
      </div>
      {note && <p id={`${id}-note`} className={`mt-1.5 text-sm ${error ? "text-danger" : "text-muted"}`}>{note}</p>}
    </div>
  );
}

export function TextField({ label, hint, error, suffix, optional, className = "", ...props }: FieldProps & ComponentProps<"input">) {
  return (
    <Field {...{ label, hint, error, suffix, optional }}>
      {(field) => <input {...field} {...props} className={`${inputClass} ${className}`} />}
    </Field>
  );
}

/** Akzeptiert Komma, Punkt und Hochkomma. Gibt null zurück, wenn die Eingabe keine Zahl ist. */
export function parseNumber(text: string): number | null {
  const cleaned = text.trim().replace(/['’\s]/g, "").replace(",", ".");
  return /^-?(\d+\.?\d*|\.\d+)$/.test(cleaned) ? Number(cleaned) : null;
}

type NumberFieldProps = FieldProps & {
  value: number | null;
  onChange: (value: number | null) => void;
  min: number; max: number; decimals?: number; nullable?: boolean; disabled?: boolean; placeholder?: string;
};
export function NumberField({ value, onChange, min, max, decimals = 0, nullable, disabled, placeholder, ...field }: NumberFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [problem, setProblem] = useState<string>();
  const shown = draft ?? (value === null ? "" : String(value));

  function update(text: string) {
    setDraft(text);
    if (text.trim() === "" && nullable) {
      setProblem(undefined);
      return onChange(null);
    }
    const parsed = parseNumber(text);
    if (parsed === null || parsed < min || parsed > max) return setProblem(`Zahl zwischen ${min} und ${max} angeben`);
    setProblem(undefined);
    onChange(Number(parsed.toFixed(decimals)));
  }
  return (
    <Field {...field} error={(draft !== null && problem) || field.error}>
      {(props) => (
        <input {...props} className={`${inputClass} tabular-nums ${field.suffix ? "pr-12" : ""}`} inputMode={decimals ? "decimal" : "numeric"}
          value={shown} disabled={disabled} placeholder={placeholder} autoComplete="off"
          onChange={(event) => update(event.target.value)}
          onBlur={() => { setDraft(null); setProblem(undefined); }} />
      )}
    </Field>
  );
}

/** Ansatz in Franken: überschreiben oder mit den Pfeilen um einen Franken ändern. */
export function PriceInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const parsed = parseNumber(value);
  const change = (difference: number) => onChange(String(Math.max(0, Math.round(((parsed ?? 0) + difference) * 100) / 100)));
  // Mit der Tastatur wirken die Pfeiltasten direkt im Feld, darum braucht es keinen eigenen Tab-Halt.
  const arrow = "flex h-6 w-7 items-center justify-center sm:w-9 hover:bg-brand-soft disabled:opacity-35";
  // Etwas höher als andere Felder, damit jeder Pfeil 24 Pixel hoch ist; der Rand gleicht es in der Zeile aus.
  return (
    <div className="-my-[3px] flex h-[3.125rem] w-24 sm:w-32 overflow-hidden rounded-lg border border-control bg-surface has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-brand">
      <input aria-label={label} aria-invalid={parsed === null || parsed < 0 ? true : undefined} inputMode="decimal" autoComplete="off" value={value}
        className="w-0 flex-1 px-2 text-right text-base tabular-nums outline-none aria-invalid:text-danger"
        onChange={(event) => onChange(event.target.value)} onFocus={(event) => event.target.select()}
        onKeyDown={(event) => {
          if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
          event.preventDefault();
          change(event.key === "ArrowUp" ? 1 : -1);
        }} />
      <div className="border-l border-line">
        <button type="button" tabIndex={-1} className={arrow} aria-label={`${label} erhöhen`} onClick={() => change(1)}><ChevronUp size={18} aria-hidden /></button>
        <button type="button" tabIndex={-1} className={arrow} aria-label={`${label} senken`} disabled={parsed === 0} onClick={() => change(-1)}><ChevronDown size={18} aria-hidden /></button>
      </div>
    </div>
  );
}

/** Mengenfeld mit Minus- und Plus-Taste. */
export function QuantityField({ label, unit, value, onChange, step, decimals, max, disabled }: {
  label: string; unit: string; value: number; onChange: (value: number) => void; step: number; decimals: number; max: number; disabled?: boolean;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const set = (next: number) => { setDraft(null); onChange(Number(Math.min(max, Math.max(0, next)).toFixed(decimals))); };
  const side = "flex size-11 items-center justify-center text-xl leading-none hover:bg-brand-soft disabled:opacity-35";
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <label htmlFor={id} className="min-w-0 text-[0.95rem]">{label}</label>
      <div className="flex shrink-0 items-center gap-2">
        <div className={`flex overflow-hidden rounded-lg border bg-surface ${value > 0 ? "border-brand" : "border-control"}`}>
          <button type="button" className={side} disabled={disabled || value <= 0} aria-label={`${label} verringern`} onClick={() => set(value - step)}>−</button>
          <input id={id} className="w-14 text-center text-base tabular-nums -outline-offset-2 disabled:text-muted" inputMode={decimals ? "decimal" : "numeric"}
            aria-describedby={`${id}-unit`} autoComplete="off" disabled={disabled} value={draft ?? String(value)}
            onFocus={(event) => event.target.select()} onBlur={() => setDraft(null)}
            onChange={(event) => {
              setDraft(event.target.value);
              const parsed = event.target.value.trim() === "" ? 0 : parseNumber(event.target.value);
              if (parsed !== null && parsed >= 0 && parsed <= max) onChange(Number(parsed.toFixed(decimals)));
            }} />
          <button type="button" className={side} disabled={disabled || value >= max} aria-label={`${label} erhöhen`} onClick={() => set(value + step)}>+</button>
        </div>
        <span id={`${id}-unit`} className="w-8 text-sm text-muted">{unit}</span>
      </div>
    </div>
  );
}

export type Choice<T extends string> = { value: T; label: string; detail?: ReactNode; preview?: ReactNode };

export function ChoiceGroup<T extends string>({ legend, value, options, onChange, disabled, columns = "grid-cols-2 sm:grid-cols-3" }: {
  legend: string; value: T | null; options: Choice<T>[]; onChange: (value: T) => void; disabled?: boolean; columns?: string;
}) {
  const name = useId();
  return (
    <fieldset disabled={disabled}>
      <legend className="mb-1.5 text-sm font-medium">{legend}</legend>
      <div className={`grid gap-2 ${columns}`}>
        {options.map((option) => (
          <label key={option.value}
            className="flex min-h-11 items-center gap-2.5 rounded-lg border border-control bg-surface px-3 py-2 transition-colors hover:border-brand has-checked:border-brand has-checked:bg-brand-soft has-checked:shadow-[inset_0_0_0_1px_var(--color-brand)] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand has-disabled:cursor-not-allowed has-disabled:opacity-70">
            <input type="radio" className="sr-only" name={name} value={option.value} checked={option.value === value} onChange={() => onChange(option.value)} />
            {option.preview}
            <span className="min-w-0">
              <span className="block text-[0.95rem] leading-snug">{option.label}</span>
              {option.detail && <span className="block text-sm text-muted">{option.detail}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Toggle({ label, hint, checked, onChange, disabled }: {
  label: string; hint?: ReactNode; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean;
}) {
  return (
    <label className="flex items-center justify-between gap-4 py-2.5">
      <span>
        <span className="block text-[0.95rem]">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)}
        className="relative h-7 w-12 shrink-0 appearance-none rounded-full bg-control transition-colors before:absolute before:left-0.5 before:top-0.5 before:size-6 before:rounded-full before:bg-white before:transition-transform checked:bg-brand checked:before:translate-x-5 disabled:opacity-60" />
    </label>
  );
}

export function Notice({ tone = "notice", children }: { tone?: "notice" | "danger" | "success"; children: ReactNode }) {
  const styles = { notice: "bg-notice text-notice-ink", danger: "bg-danger-soft text-danger", success: "bg-brand-soft text-brand" };
  return <div role={tone === "danger" ? "alert" : "status"} className={`rounded-lg px-4 py-3 text-sm ${styles[tone]}`}>{children}</div>;
}
