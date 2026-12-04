import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, FilePlus2, GitCompareArrows } from "lucide-react";

import { DemoBadge, OverallBadge, PageHeader, Panel, PanelTitle } from "@/components/bits";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { AGENTS } from "@/lib/pipeline";
import { analysesListQuery } from "@/lib/queries";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () =>
    pageHead("Dashboard", "Overview of regulatory analyses, conflicts found and amendments simulated in LexForge AI."),
  loader: ({ context }) => context.queryClient.ensureQueryData(analysesListQuery),
  component: Dashboard,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const SEVERITIES = [
  { key: "critical", label: "Critical", bar: "bg-critical" },
  { key: "high", label: "High", bar: "bg-high" },
  { key: "medium", label: "Medium", bar: "bg-medium" },
  { key: "low", label: "Low", bar: "bg-low" },
] as const;

function Dashboard() {
  const { data: all } = useSuspenseQuery(analysesListQuery);
  const saved = all.filter((a) => !a.demo);
  // With nothing saved yet, the figures come from the built-in demo and are labelled as such.
  const usingDemo = saved.length === 0;
  const source = usingDemo ? all : saved;
  const sum = (pick: (a: (typeof source)[number]) => number) => source.reduce((n, a) => n + pick(a), 0);
  const stats = [
    { label: "Analyses run", value: source.length, tone: "text-foreground" },
    { label: "Direct conflicts", value: sum((a) => a.stats.direct), tone: "text-critical" },
    { label: "Potential conflicts", value: sum((a) => a.stats.potential), tone: "text-high" },
    { label: "Amendments simulated", value: source.filter((a) => a.amendment_title).length, tone: "text-primary-glow" },
  ];
  const severity = SEVERITIES.map((s) => ({ ...s, value: sum((a) => a.stats[s.key]) }));
  const max = Math.max(1, ...severity.map((s) => s.value));
  const recent = all.slice(0, 5);

  return (
    <>
      <PageHeader
        eyebrow="Dashboard"
        title="Regulatory conflict overview"
        description="Map a product feature against two legal regimes, see where they collide, and get engineering workarounds traced to the statutory wording."
        actions={
          <>
            <Button asChild className="bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-90">
              <Link to="/new-analysis">
                <FilePlus2 /> New analysis
              </Link>
            </Button>
            <Button asChild variant="outline" className="bg-transparent">
              <Link to="/amendments">
                <GitCompareArrows /> Simulate amendment
              </Link>
            </Button>
          </>
        }
      />

      {usingDemo ? (
        <p className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <DemoBadge /> No analysis has been run yet, so the figures below come from the built-in sample.
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s, i) => (
          <div key={s.label} className="glass animate-rise rounded-2xl p-5" style={{ animationDelay: `${i * 70}ms` }}>
            <p className={`font-display text-4xl font-semibold ${s.tone}`}>{s.value}</p>
            <p className="mt-2 text-xs uppercase tracking-wider text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Panel className="lg:col-span-2">
          <PanelTitle hint="Conflicts across all analyses, by severity.">Severity distribution</PanelTitle>
          <ul className="space-y-4">
            {severity.map((s) => (
              <li key={s.key}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span>{s.label}</span>
                  <span className="font-mono text-muted-foreground">{s.value}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-background/60">
                  <div className={`h-full rounded-full ${s.bar} transition-[width] duration-700`} style={{ width: `${(s.value / max) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="lg:col-span-3">
          <PanelTitle hint="Five specialised agents run in sequence. The last one re-checks the others.">Agent pipeline</PanelTitle>
          <ol className="grid gap-3 sm:grid-cols-2">
            {AGENTS.map((agent, i) => (
              <li key={agent.key} className="flex gap-3 rounded-xl border border-border bg-background/40 p-3 transition-colors hover:border-primary/50">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-primary/40 font-mono text-xs text-primary-glow">{i + 1}</span>
                <div className="min-w-0">
                  <p className="text-sm font-medium">{agent.name}</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">{agent.task}</p>
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      <Panel className="mt-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Recent analyses</h2>
          <Link to="/history" className="flex items-center gap-1 text-sm text-primary-glow hover:underline">
            View all <ArrowRight className="size-4" />
          </Link>
        </div>
        <ul className="divide-y divide-border">
          {recent.map((a) => (
            <li key={a.id}>
              <Link
                to="/analysis/$id"
                params={{ id: a.id }}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-accent/30"
              >
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    <span className="truncate">{a.feature_name}</span>
                    {a.demo ? <DemoBadge /> : null}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {a.jurisdiction_a} vs {a.jurisdiction_b} · {formatDate(a.created_at)}
                  </p>
                </div>
                <span className="hidden sm:block">
                  <OverallBadge value={a.stats.overall} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
