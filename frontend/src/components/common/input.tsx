import { useId, type ReactNode, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  prefix?: string;
  leadingIcon?: ReactNode;
  trailingAction?: ReactNode;
  error?: string;
  hint?: string;
  labelClassName?: string;
};
export function Input({
  label,
  prefix,
  leadingIcon,
  trailingAction,
  error,
  hint,
  id,
  className,
  labelClassName,
  ...props
}: Props) {
  const generated = useId();
  const inputId = id ?? generated;
  const description =
    [
      props["aria-describedby"],
      hint && `${inputId}-hint`,
      error && `${inputId}-error`,
    ]
      .filter(Boolean)
      .join(" ") || undefined;
  const control = (
    <input
      {...props}
      id={inputId}
      aria-invalid={error ? true : props["aria-invalid"]}
      aria-describedby={description}
      className={cn(
        "field-control",
        prefix && "input-prefixed",
        Boolean(leadingIcon) && "field-with-icon",
        Boolean(trailingAction) && "field-with-action",
        error && "border-danger",
        className,
      )}
    />
  );
  return (
    <div className="space-y-2">
      <label
        htmlFor={inputId}
        className={cn("block text-sm font-medium", labelClassName)}
      >
        {label}
      </label>
      {prefix || leadingIcon || trailingAction ? (
        <div className="input-prefix-control">
          {(prefix || leadingIcon) && (
            <span className="input-prefix-symbol" aria-hidden="true">
              {leadingIcon ?? prefix}
            </span>
          )}
          {control}
          {trailingAction && <div className="field-action">{trailingAction}</div>}
        </div>
      ) : (
        control
      )}
      {hint && (
        <p id={`${inputId}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${inputId}-error`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
