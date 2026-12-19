"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertCircleIcon } from "@/components/Icons";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("CloudWise route error:", error);
  }, [error]);

  return (
    <section
      role="alert"
      className="card-surface mx-auto max-w-lg rounded-xl border border-border-subtle bg-surface p-6 text-center sm:p-8"
    >
      <span className="mx-auto inline-flex size-10 items-center justify-center rounded-lg bg-error-soft text-error">
        <AlertCircleIcon className="size-5" />
      </span>
      <h1 className="mt-4 text-lg font-semibold tracking-tight text-foreground">
        Unable to display this view
      </h1>
      <p className="mt-1.5 text-sm leading-6 text-foreground-secondary">
        CloudWise encountered an unexpected rendering error. Retry this view or
        return to the dashboard.
      </p>
      {error.digest ? (
        <p className="mt-3 font-mono text-xs text-foreground-muted">
          Reference: {error.digest}
        </p>
      ) : null}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-10 items-center rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex min-h-10 items-center rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted"
        >
          Return to Dashboard
        </Link>
      </div>
    </section>
  );
}
