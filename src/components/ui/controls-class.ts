const buttonStyles = {
  primary: "bg-brand text-white hover:bg-brand-hover",
  secondary: "border border-control bg-surface text-ink hover:border-brand hover:bg-brand-soft",
  ghost: "text-ink hover:bg-brand-soft",
  danger: "bg-danger text-white hover:brightness-90",
};
export type ButtonVariant = keyof typeof buttonStyles;

export function buttonClass(variant: ButtonVariant = "primary", extra = "") {
  return `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-[0.95rem] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${buttonStyles[variant]} ${extra}`;
}

export const inputClass =
  "w-full min-h-11 rounded-lg border border-control bg-surface px-3 text-base outline-offset-0 placeholder:text-muted aria-invalid:border-danger disabled:bg-paper disabled:text-muted";
