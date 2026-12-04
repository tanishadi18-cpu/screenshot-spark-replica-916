import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { FlaskConical, GitCompareArrows, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AgentProgress } from "@/components/AgentProgress";
import { AmendmentComparison } from "@/components/AmendmentComparison";
import { AnalysisPicker } from "@/components/AnalysisPicker";
import { DemoBadge, Disclaimer, PageHeader, Panel, PanelTitle } from "@/components/bits";
import { ConflictMatrix } from "@/components/ConflictMatrix";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAnalysisRunner } from "@/hooks/use-analysis-runner";
import { DEMO_ID, LIMITS, amendmentSchema, type AnalysisRecord, type JurisdictionKey } from "@/lib/analysis-types";
import { DEMO_AMENDED_PROVISION_B } from "@/lib/demo-data";
import { diffRows, normaliseText } from "@/lib/evidence";
import { pageHead } from "@/lib/head";
import { analysesListQuery, analysisQuery } from "@/lib/queries";

export const Route = createFileRoute("/amendments")({
  head: () => pageHead("Amendment Simulator", "Introduce a simulated regulatory amendment and see how an earlier analysis changes."),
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
  component: AmendmentsPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function AmendmentsPage() {
  const { id } = Route.useLoaderData();
  const navigate = Route.useNavigate();
  const { data: analyses } = useSuspenseQuery(analysesListQuery);
  const { data: base } = useSuspenseQuery(analysisQuery(id));
  return (
    <>
      <PageHeader
        eyebrow="Amendment Simulator"
        title="What if the law changes?"
        description="Edit one jurisdiction's provision as a proposed amendment. The earlier analysis is re-evaluated and compared before and after."
      />
      <Panel className="mb-6">
        <PanelTitle>Analysis to re-evaluate</PanelTitle>
        <div className="flex flex-wrap items-center gap-3">
          <AnalysisPicker analyses={analyses} value={id} label="Analysis to re-evaluate" onChange={(next) => navigate({ search: { id: next } })} />
          {base.demo ? <DemoBadge /> : null}
        </div>
      </Panel>
      <Simulator key={id} base={base} />
    </>
  );
}

function Simulator({ base }: { base: AnalysisRecord }) {
  const runner = useAnalysisRunner();
  const [target, setTarget] = useState<JurisdictionKey>("B");
  const [title, setTitle] = useState("");
  const [text, setText] = useState(base.provision_b);
  const [problem, setProblem] = useState<string | null>(null);
  const [after, setAfter] = useState<AnalysisRecord | null>(null);
  const current = target === "A" ? base.provision_a : base.provision_b;
  const jurisdiction = target === "A" ? base.jurisdiction_a : base.jurisdiction_b;

  function pick(next: JurisdictionKey) {
    setTarget(next);
    setText(next === "A" ? base.provision_a : base.provision_b);
    setProblem(null);
  }

  async function simulate() {
    const amendment = amendmentSchema.safeParse({ base_id: base.id, target, title, text });
    if (!amendment.success) {
      setProblem(title.trim() ? "Enter the amended provision text." : "Give the amendment a short title.");
      return;
    }
    if (normaliseText(amendment.data.text) === normaliseText(current)) {
      setProblem("The amended text is the same as the current provision. Change the wording first.");
      return;
    }
    setProblem(null);
    setAfter(null);
    const input = {
      feature_name: base.feature_name,
      feature_description: base.feature_description,
      jurisdiction_a: base.jurisdiction_a,
      jurisdiction_b: base.jurisdiction_b,
      provision_a: target === "A" ? amendment.data.text : base.provision_a,
      provision_b: target === "B" ? amendment.data.text : base.provision_b,
      supporting_docs: base.supporting_docs,
    };
    const previous = base.result.rows.map((r) => ({ id: r.id, requirement: r.requirement }));
    const done = await runner.run(input, amendment.data, previous);
    if (done) show(done);
  }

  function show(done: NonNullable<Awaited<ReturnType<typeof runner.run>>>) {
    setAfter({
      ...done.input,
      id: done.id,
      created_at: new Date().toISOString(),
      parent_id: null,
      amendment: done.amendment,
      result: done.result,
      demo: false,
    });
    toast.success("Amendment simulated and saved to history");
  }

  const changes = after ? new Map(diffRows(base.result.rows, after.result.rows).map((d) => [d.id, d.change])) : undefined;

  return (
    <>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Panel>
          <PanelTitle hint={`${base.feature_name}: ${base.jurisdiction_a} vs ${base.jurisdiction_b}`}>Simulated amendment</PanelTitle>
          <form
            className="space-y-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void simulate();
            }}
          >
            <fieldset disabled={runner.running}>
              <legend className="mb-1.5 text-sm font-medium">Which jurisdiction is amended?</legend>
              <div className="flex flex-wrap gap-2">
                {(["A", "B"] as const).map((k) => (
                  <Button key={k} type="button" variant={target === k ? "default" : "outline"} aria-pressed={target === k} className={target === k ? "" : "bg-transparent"} onClick={() => pick(k)}>
                    Jurisdiction {k}
                  </Button>
                ))}
              </div>
              <p className="mt-1.5 text-sm text-muted-foreground">{jurisdiction}</p>
            </fieldset>
            <div className="space-y-1.5">
              <Label htmlFor="amendment-title">Amendment title</Label>
              <Input id="amendment-title" value={title} maxLength={200} disabled={runner.running} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Records Integrity (Amendment) Act" className="bg-background/40" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="amendment-text">Amended provision text</Label>
              <Textarea id="amendment-text" value={text} rows={12} maxLength={LIMITS.provision} disabled={runner.running} onChange={(e) => setText(e.target.value)} className="bg-background/40 font-mono text-[13px] leading-relaxed" />
              <p className="text-xs text-muted-foreground">Starts with the current wording. Edit it to the text as it would read after the amendment.</p>
            </div>
            {problem ?? runner.error ? (
              <div role="alert" className="rounded-xl border border-critical/40 bg-critical/10 p-3 text-sm text-critical">
                <p>{problem ?? runner.error}</p>
                {!problem && runner.canRetrySave ? (
                  <Button type="button" size="sm" className="mt-3" disabled={runner.running} onClick={async () => { const done = await runner.retrySave(); if (done) show(done); }}>
                    Save result again
                  </Button>
                ) : null}
              </div>
            ) : null}
            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={runner.running} className="bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-90">
                {runner.running ? <Loader2 className="animate-spin" /> : <GitCompareArrows />}
                {runner.running ? "Re-evaluating…" : "Simulate amendment"}
              </Button>
              {base.demo ? (
                <Button
                  type="button"
                  variant="outline"
                  className="bg-transparent"
                  disabled={runner.running}
                  onClick={() => {
                    setTarget("B");
                    setTitle("Financial Records Integrity (Amendment) Act (fictional)");
                    setText(DEMO_AMENDED_PROVISION_B);
                    setProblem(null);
                  }}
                >
                  <FlaskConical /> Load sample amendment
                </Button>
              ) : null}
            </div>
          </form>
        </Panel>
        <aside className="space-y-6 xl:sticky xl:top-8 xl:self-start">
          <Panel>
            <PanelTitle hint="All five agents run again on the amended text.">Agent pipeline</PanelTitle>
            <AgentProgress states={runner.states} />
          </Panel>
        </aside>
      </div>

      {after ? (
        <div className="mt-6 space-y-6">
          <AmendmentComparison before={base} after={after} />
          <Panel>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Updated conflict matrix</h2>
              <Button asChild size="sm">
                <Link to="/analysis/$id" params={{ id: after.id }}>Open full report</Link>
              </Button>
            </div>
            <ConflictMatrix jurisdictionA={after.jurisdiction_a} jurisdictionB={after.jurisdiction_b} result={after.result} {...(changes ? { changes } : {})} />
          </Panel>
        </div>
      ) : null}
      <Disclaimer className="mt-6" />
    </>
  );
}
