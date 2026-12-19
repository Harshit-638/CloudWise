import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowRightIcon } from "@/components/Icons";
import { ScenariosList } from "@/components/scenarios/ScenariosList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PROJECT_INFO } from "@/config/cloudwise";
import { isDatabaseConfigured, sanitizeDbErrorForLog } from "@/lib/db";
import { SAMPLE_SCENARIOS } from "@/lib/sample-scenarios";
import { listScenarios, type SavedScenarioRecord } from "@/lib/scenarios";

export const metadata: Metadata = {
  title: `Saved Estimates — ${PROJECT_INFO.name}`,
  description: "Open, compare, share, and manage your cloud cost estimates.",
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
        "Unable to load saved estimates right now. Please try again shortly.";
    }
  }

  return (
    <ScenariosList
      initialScenarios={scenarios}
      sampleScenarios={SAMPLE_SCENARIOS}
      databaseConfigured={configured}
      loadError={loadError}
    />
  );
}

export default function ScenariosPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        section="Saved Estimates"
        title="Saved estimates"
        description="Open, compare, and share your cloud cost reports."
        actions={
          <Link
            href="/advisor"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            <span>Create cost estimate</span>
            <ArrowRightIcon className="size-4" />
          </Link>
        }
      />

      <Suspense
        fallback={
          <div className="card-surface rounded-xl border border-border-subtle bg-surface p-6 text-sm text-foreground-muted">
            Loading saved estimates...
          </div>
        }
      >
        <ScenariosContent />
      </Suspense>
    </div>
  );
}
