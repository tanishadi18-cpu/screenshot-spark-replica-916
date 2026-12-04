import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { FilePlus2, GitCompareArrows, Table2 } from "lucide-react";

import { DemoBadge, OverallBadge, PageHeader, Panel } from "@/components/bits";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { analysesListQuery } from "@/lib/queries";

export const Route = createFileRoute("/history")({
  head: () => pageHead("Analysis History", "Every regulatory analysis and amendment simulation run in LexForge AI."),
  loader: ({ context }) => context.queryClient.ensureQueryData(analysesListQuery),
  component: HistoryPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function HistoryPage() {
  const { data: analyses } = useSuspenseQuery(analysesListQuery);
  return (
    <>
      <PageHeader
        eyebrow="Analysis History"
        title="Past analyses"
        description="Shared with everyone who has the link. Open a report, view its matrix or simulate an amendment on it."
        actions={
          <Button asChild className="bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-90">
            <Link to="/new-analysis">
              <FilePlus2 /> New analysis
            </Link>
          </Button>
        }
      />
      <ul className="space-y-4">
        {analyses.map((a) => (
          <li key={a.id}>
            <Panel className="transition-colors hover:border-primary/40">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to="/analysis/$id" params={{ id: a.id }} className="text-lg font-semibold hover:text-primary-glow">
                      {a.feature_name}
                    </Link>
                    {a.demo ? <DemoBadge /> : null}
                    {a.amendment_title ? (
                      <span className="rounded-full border border-primary/40 bg-primary/10 px-2.5 py-0.5 text-xs text-primary-glow">
                        Amendment: {a.amendment_title}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {a.jurisdiction_a} vs {a.jurisdiction_b}
                  </p>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">{formatDate(a.created_at)}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                    <OverallBadge value={a.stats.overall} />
                    <span className="text-critical">{a.stats.direct} direct</span>
                    <span className="text-high">{a.stats.potential} potential</span>
                    <span className="text-medium">{a.stats.apparent} apparent</span>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button asChild size="sm">
                    <Link to="/analysis/$id" params={{ id: a.id }}>Open report</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline" className="bg-transparent">
                    <Link to="/matrix" search={{ id: a.id }}>
                      <Table2 /> Matrix
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="outline" className="bg-transparent">
                    <Link to="/amendments" search={{ id: a.id }}>
                      <GitCompareArrows /> Amend
                    </Link>
                  </Button>
                </div>
              </div>
            </Panel>
          </li>
        ))}
      </ul>
    </>
  );
}
