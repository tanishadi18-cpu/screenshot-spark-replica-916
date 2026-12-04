import { ArrowRight, Minus, Plus } from "lucide-react";

import { ConflictBadge, OverallBadge, Panel, PanelTitle, SeverityBadge } from "@/components/bits";
import { ChangeBadge, Reference } from "@/components/ConflictMatrix";
import type { AnalysisRecord, MatrixRow } from "@/lib/analysis-types";
import { computeStats, diffObligations, diffRows } from "@/lib/evidence";

function RowState({ row }: { row: MatrixRow | null }) {
  if (!row) return <span className="text-sm text-muted-foreground">Not present</span>;
  return (
    <span className="flex flex-wrap gap-1.5">
      <ConflictBadge value={row.conflict} />
      <SeverityBadge value={row.severity} />
    </span>
  );
}

function Count({ label, before, after }: { label: string; before: number; after: number }) {
  const delta = after - before;
  return (
    <div className="rounded-xl border border-border bg-background/40 p-4">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 flex items-baseline gap-2 font-display text-2xl font-semibold">
        <span className="text-muted-foreground">{before}</span>
        <ArrowRight className="size-4 self-center text-muted-foreground" />
        <span>{after}</span>
        {delta !== 0 ? <span className={`text-sm ${delta > 0 ? "text-critical" : "text-success"}`}>{delta > 0 ? `+${delta}` : delta}</span> : null}
      </p>
    </div>
  );
}

export function AmendmentComparison({ before, after }: { before: AnalysisRecord; after: AnalysisRecord }) {
  const amendment = after.amendment;
  const rows = diffRows(before.result.rows, after.result.rows);
  const moved = rows.filter((r) => r.change !== "unchanged");
  const obligations = diffObligations(before.result.obligations, after.result.obligations);
  const b = computeStats(before.result);
  const a = computeStats(after.result);
  const target = amendment?.target ?? "B";
  const beforeText = target === "A" ? before.provision_a : before.provision_b;
  const afterText = target === "A" ? after.provision_a : after.provision_b;
  const label = (r: AnalysisRecord, sourceId: string) => r.result.sources.find((s) => s.id === sourceId)?.label ?? "Supplied text";

  return (
    <div className="space-y-6">
      <Panel>
        <PanelTitle hint={`Amended text for ${target === "A" ? after.jurisdiction_a : after.jurisdiction_b}. The earlier specification was re-evaluated against it.`}>
          Before and after: {amendment?.title ?? "amendment"}
        </PanelTitle>
        <div className="flex flex-wrap items-center gap-3">
          <OverallBadge value={before.result.overall} />
          <ArrowRight className="size-4 text-muted-foreground" />
          <OverallBadge value={after.result.overall} />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Count label="Direct conflicts" before={b.direct} after={a.direct} />
          <Count label="Potential conflicts" before={b.potential} after={a.potential} />
          <Count label="Apparent conflicts" before={b.apparent} after={a.apparent} />
          <Count label="Matrix rows" before={b.rows} after={a.rows} />
        </div>
      </Panel>

      <Panel>
        <PanelTitle hint="Rows that are new, changed or no longer present after the amendment.">Changes to the conflict matrix</PanelTitle>
        {moved.length ? (
          <ul className="space-y-3">
            {moved.map((d) => (
              <li key={d.id} className="rounded-xl border border-border bg-background/40 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <ChangeBadge value={d.change} />
                  <span className="font-mono text-xs text-muted-foreground">{d.id}</span>
                  <span className="font-medium">{(d.after ?? d.before)?.requirement}</span>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                  <div>
                    <p className="mb-1 text-xs uppercase tracking-wider text-muted-foreground">Before</p>
                    <RowState row={d.before} />
                  </div>
                  <ArrowRight className="hidden size-4 text-muted-foreground sm:block" />
                  <div>
                    <p className="mb-1 text-xs uppercase tracking-wider text-muted-foreground">After</p>
                    <RowState row={d.after} />
                  </div>
                </div>
                {d.after ? <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{d.after.explanation}</p> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">The amendment did not change any row of the conflict matrix.</p>
        )}
      </Panel>

      <Panel>
        <PanelTitle hint="Obligations whose quoted wording exists on only one side of the amendment.">Changed obligations</PanelTitle>
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-primary-glow">
              <Plus className="size-4" /> Introduced by the amendment
            </h3>
            {obligations.added.length ? (
              <ul className="space-y-2">
                {obligations.added.map((o) => (
                  <Reference key={o.id} obligation={o} sourceLabel={label(after, o.source_id)} />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">None.</p>
            )}
          </div>
          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-critical">
              <Minus className="size-4" /> No longer in the text
            </h3>
            {obligations.removed.length ? (
              <ul className="space-y-2">
                {obligations.removed.map((o) => (
                  <Reference key={o.id} obligation={o} sourceLabel={label(before, o.source_id)} />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">None.</p>
            )}
          </div>
        </div>
      </Panel>

      <Panel>
        <PanelTitle>Provision text</PanelTitle>
        <div className="grid gap-4 lg:grid-cols-2">
          {[
            { title: "Before the amendment", text: beforeText },
            { title: "After the amendment", text: afterText },
          ].map((side) => (
            <div key={side.title}>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{side.title}</h3>
              <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-xl border border-border bg-background/50 p-4 font-mono text-[13px] leading-relaxed">{side.text}</pre>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
