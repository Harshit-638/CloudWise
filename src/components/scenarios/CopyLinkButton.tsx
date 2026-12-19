"use client";

import { useEffect, useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/Icons";

interface CopyLinkButtonProps {
  href: string;
  label?: string;
  compact?: boolean;
}

export function CopyLinkButton({
  href,
  label = "Copy link",
  compact = false,
}: CopyLinkButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2400);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    try {
      const fullUrl = new URL(href, window.location.origin).toString();
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? "Shareable link copied" : `${label} (${href})`}
      className={
        compact
          ? `inline-flex min-h-9 items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              copied
                ? "border-success/40 bg-success-soft text-success"
                : "border-border bg-surface text-foreground-secondary hover:bg-surface-muted hover:text-foreground"
            }`
          : `inline-flex min-h-11 items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
              copied
                ? "border-success/40 bg-success-soft text-success"
                : "border-border bg-surface text-foreground hover:bg-surface-muted"
            }`
      }
    >
      {copied ? (
        <CheckIcon className={compact ? "size-3.5" : "size-4"} />
      ) : (
        <CopyIcon className={compact ? "size-3.5" : "size-4"} />
      )}
      <span>{copied ? "Copied" : label}</span>
    </button>
  );
}
