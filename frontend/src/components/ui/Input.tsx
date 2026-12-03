import type { InputHTMLAttributes } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string;
  hint?: string;
}

export function Input({
  id,
  label,
  error,
  hint,
  className = "",
  ...props
}: InputProps) {
  const errorId = `${id}-err`;
  const hintId = `${id}-hint`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-bold text-farm-forest mb-1.5"
      >
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`w-full px-3.5 py-2.5 rounded-xl bg-farm-cream border text-sm text-farm-charcoal focus:outline-none focus:border-farm-emerald ${
          error ? "border-farm-terracotta" : "border-farm-border"
        } ${className}`}
        {...props}
      />
      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-xs text-farm-terracotta font-medium mt-1"
        >
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={hintId} className="text-[11px] text-farm-slate mt-1">
          {hint}
        </p>
      )}
    </div>
  );
}
