import type { HTMLAttributes } from "react";

type BadgeVariant =
  | "forest"
  | "emerald"
  | "turmeric"
  | "terracotta"
  | "mist"
  | "neutral";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  forest: "bg-farm-forest text-white",
  emerald: "bg-farm-emerald text-white",
  turmeric: "bg-farm-turmeric text-farm-deep",
  terracotta: "bg-farm-terracottaTint text-farm-terracotta",
  mist: "bg-farm-mist text-farm-emerald border border-farm-border",
  neutral: "bg-farm-cream text-farm-slate border border-farm-border",
};

export function Badge({
  variant = "mist",
  className = "",
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${BADGE_CLASSES[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
