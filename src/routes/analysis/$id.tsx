import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { GitCompareArrows } from "lucide-react";

import { AmendmentComparison } from "@/components/AmendmentComparison";
import { DemoBadge, PageHeader, Panel } from "@/components/bits";
import { ExportButton } from "@/components/ExportButton";
import { ResultsView } from "@/components/ResultsView";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { diffRows } from "@/lib/evidence";
import { formatDate } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { analysisQuery } from "@/lib/queries";

export const Route = createFileRoute("/analysis/$id")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(analysisQuery(params.id)),
  head: ({ loaderData }) =>
    loaderData
      ? pageHead(loaderData.feature_name, `Regulatory conflict report: ${loaderData.jurisdiction_a} vs ${loaderData.jurisdiction_b}.`)
      : { meta: [{ title: "Analysis · LexForge AI" }, { name: "robots", content: "noindex" }] },
  component: AnalysisPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function AnalysisPage() {
  const { id } = Route.useParams();
  const { data: record } = useSuspenseQuery(analysisQuery(id));
  const baseId = record.amendment?.base_id;
  // The analysis this amendment was simulated on; it may no longer exist.
  const base = useQuery({ ...analysisQuery(baseId ?? id), enabled: baseId !== undefined, retry: false });
  const before = baseId ? base.data : undefined;
  const changes = before ? new Map(diffRows(before.result.rows, record.result.rows).map((d) => [d.id, d.change])) : undefined;

  return (
    <div key={id}>
      <PageHeader
        eyebrow={record.amendment ? "Amendment simulation" : "Results"}
        title={record.feature_name}
        description={`${record.jurisdiction_a} vs ${record.jurisdiction_b} · ${formatDate(record.created_at)}`}
        actions={
          <>
            <ExportButton record={record} />
            <Button asChild variant="outline" className="bg-transparent">
              <Link to="/amendments" search={{ id }}>
                <GitCompareArrows /> Simulate amendment
              </Link>
            </Button>
          </>
        }
      />
      {record.demo ? (
        <p className="mb-6 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <DemoBadge /> Built-in sample. Jurisdiction B is a fictional statute written for this demo.
        </p>
      ) : null}

      <Panel className="mb-6">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Feature analysed</h2>
        <p className="mt-2 max-w-3xl leading-relaxed">{record.feature_description}</p>
      </Panel>

      {record.amendment && before ? (
        <div className="mb-6">
          <AmendmentComparison before={before} after={record} />
        </div>
      ) : null}

      <ResultsView record={record} {...(changes ? { changes } : {})} />
    </div>
  );
}
