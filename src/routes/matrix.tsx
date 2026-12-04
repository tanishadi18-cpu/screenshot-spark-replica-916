import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";

import { AnalysisPicker } from "@/components/AnalysisPicker";
import { DemoBadge, Disclaimer, OverallBadge, PageHeader, Panel } from "@/components/bits";
import { ConflictMatrix } from "@/components/ConflictMatrix";
import { ExportButton } from "@/components/ExportButton";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { DEMO_ID } from "@/lib/analysis-types";
import { pageHead } from "@/lib/head";
import { analysesListQuery, analysisQuery } from "@/lib/queries";

export const Route = createFileRoute("/matrix")({
  head: () => pageHead("Conflict Matrix", "Formal conflict matrix comparing two jurisdictions' requirements for a product feature."),
  validateSearch: (s: Record<string, unknown>): { id?: string } => {
    const id = s["id"];
    return typeof id === "string" && id.length <= 40 ? { id } : {};
  },
  loaderDeps: ({ search }) => ({ id: search.id }),
  loader: async ({ context, deps }) => {
    const list = await context.queryClient.ensureQueryData(analysesListQuery);
    const id = deps.id ?? list[0]?.id ?? DEMO_ID;
    await context.queryClient.ensureQueryData(analysisQuery(id));
    return { id };
  },
  component: MatrixPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function MatrixPage() {
  const { id } = Route.useLoaderData();
  const navigate = Route.useNavigate();
  const { data: analyses } = useSuspenseQuery(analysesListQuery);
  const { data: record } = useSuspenseQuery(analysisQuery(id));

  return (
    <>
      <PageHeader
        eyebrow="Conflict Matrix"
        title="Requirement by requirement"
        description="Each row compares what the two jurisdictions demand, how they conflict, and how severe it is."
        actions={<ExportButton record={record} />}
      />
      <Panel className="mb-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <AnalysisPicker analyses={analyses} value={id} label="Analysis" onChange={(next) => navigate({ search: { id: next } })} />
          <div className="flex flex-wrap items-center gap-2">
            {record.demo ? <DemoBadge /> : null}
            <OverallBadge value={record.result.overall} />
            <Button asChild size="sm" variant="outline" className="bg-transparent">
              <Link to="/analysis/$id" params={{ id }}>Full report</Link>
            </Button>
          </div>
        </div>
      </Panel>
      <Panel key={id}>
        <h2 className="mb-4 text-lg font-semibold">{record.feature_name}</h2>
        <ConflictMatrix jurisdictionA={record.jurisdiction_a} jurisdictionB={record.jurisdiction_b} result={record.result} />
      </Panel>
      <Disclaimer className="mt-6" />
    </>
  );
}
