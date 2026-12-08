import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
export type ButtonVariant = "primary" | "secondary" | "accent" | "subtle";
export function buttonStyles(
  variant: ButtonVariant = "primary",
  className?: string,
) {
  const tones = {
    primary: "bg-action text-inverse [background-image:var(--action-gradient)] hover:bg-action-hover hover:bg-none",
    secondary:
      "border border-input-border bg-surface text-primary hover:bg-primary-tint",
    accent: "bg-accent text-on-accent hover:bg-accent-hover",
    subtle: "bg-surface text-primary hover:bg-primary-tint",
  };
  return cn(
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-4 py-3 text-center text-base font-semibold leading-6 transition-colors disabled:cursor-not-allowed disabled:opacity-60",
    tones[variant],
    className,
  );
}
type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  loading?: boolean;
};
export function Button({
  className,
  variant = "primary",
  loading,
  disabled,
  children,
  type = "button",
  ...props
}: Props) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonStyles(variant, className)}
    >
      {loading && <span aria-hidden="true">…</span>}
      {children}
    </button>
  );
}
