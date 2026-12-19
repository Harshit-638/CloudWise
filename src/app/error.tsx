"use client";

import Link from "next/link";
import { useEffect } from "react";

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
      className="card-surface mx-auto max-w-xl rounded-2xl border border-border bg-surface p-8 text-center"
    >
      <p className="inline-flex rounded-full bg-amber-soft px-3 py-1 text-xs font-semibold text-amber">
        Something went wrong
      </p>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">
        Unable to display this view
      </h1>
      <p className="mt-2 text-sm leading-6 text-foreground-muted">
        CloudWise hit an unexpected rendering error. You can retry the view or
        return safely to the main dashboard.
      </p>
      {error.digest ? (
        <p className="mt-3 font-mono text-xs text-foreground-muted">
          Reference: {error.digest}
        </p>
      ) : null}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex items-center rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-surface-muted"
        >
          Return to Dashboard
        </Link>
      </div>
    </section>
  );
}
