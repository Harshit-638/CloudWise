import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowRightIcon } from "@/components/Icons";
import { ScenariosList } from "@/components/scenarios/ScenariosList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PROJECT_INFO } from "@/config/cloudwise";
import { isDatabaseConfigured, sanitizeDbErrorForLog } from "@/lib/db";
import { listScenarios, type SavedScenarioRecord } from "@/lib/scenarios";

export const metadata: Metadata = {
  title: `Saved Scenarios — ${PROJECT_INFO.name}`,
  description:
    "View, compare, and share saved CloudWise scenarios persisted in Neon PostgreSQL.",
};

async function ScenariosContent() {
  await connection();
  const configured = isDatabaseConfigured();
  let scenarios: SavedScenarioRecord[] = [];
  let loadError: string | undefined;

  if (configured) {
    try {
      scenarios = await listScenarios();
    } catch (error) {
      console.error(
        "Failed to fetch scenarios from PostgreSQL:",
        sanitizeDbErrorForLog(error)
      );
      loadError =
        "Unable to fetch scenarios from PostgreSQL right now. Please try again shortly.";
    }
  }

  return (
    <ScenariosList
      initialScenarios={scenarios}
      databaseConfigured={configured}
      loadError={loadError}
    />
  );
}

export default function ScenariosPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        section="Saved scenarios"
        title="Saved scenarios & comparison"
        description="Browse workload estimates stored in Neon PostgreSQL, filter or compare any two side by side, and open shareable /scenario/[id] reports."
        actions={
          <Link
            href="/advisor"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            <span>New cost estimate</span>
            <ArrowRightIcon className="size-4" />
          </Link>
        }
      />

      <Suspense
        fallback={
          <div className="card-surface rounded-xl border border-border-subtle bg-surface p-8 text-sm text-foreground-muted">
            Loading scenarios from Neon PostgreSQL...
          </div>
        }
      >
        <ScenariosContent />
      </Suspense>
    </div>
  );
}
