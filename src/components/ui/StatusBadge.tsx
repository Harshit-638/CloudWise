import type { ReactNode } from "react";

type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger";

const TONE_STYLES: Record<BadgeTone, string> = {
  neutral: "border-border-subtle bg-surface-muted text-foreground-secondary",
  accent: "border-accent/20 bg-accent-soft text-accent",
  success: "border-success/25 bg-success-soft text-success",
  warning: "border-amber/25 bg-amber-soft text-amber",
  danger: "border-error/25 bg-error-soft text-error",
};

const DOT_STYLES: Record<BadgeTone, string> = {
  neutral: "bg-foreground-muted",
  accent: "bg-accent",
  success: "bg-success",
  warning: "bg-amber",
  danger: "bg-error",
};

export function StatusBadge({
  children,
  tone = "neutral",
  dot = false,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${TONE_STYLES[tone]}`}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className={`size-1.5 rounded-full ${DOT_STYLES[tone]}`}
        />
      ) : null}
      <span>{children}</span>
    </span>
  );
}
