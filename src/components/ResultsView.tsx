import { AlertTriangle, CircleHelp, FileSearch, ShieldX, Wrench } from "lucide-react";

import { Disclaimer, OverallBadge, Panel, PanelTitle } from "@/components/bits";
import { ConflictMatrix, Reference } from "@/components/ConflictMatrix";
import type { AnalysisRecord } from "@/lib/analysis-types";
import { computeStats, type RowChange } from "@/lib/evidence";

function Tile({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-xl border border-border bg-background/40 p-4">
      <p className={`font-display text-3xl font-semibold ${tone}`}>{value}</p>
      <p className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
    </div>
  );
}

export function ResultsView({ record, changes }: { record: AnalysisRecord; changes?: Map<string, RowChange> }) {
  const { result } = record;
  const stats = computeStats(result);
  const verified = result.obligations.filter((o) => o.verified);
  const withheld = result.obligations.filter((o) => !o.verified);
  const recommended = result.rows.filter((r) => r.solution);
  const unaddressed = result.unaddressed_mandatory
    .map((id) => result.obligations.find((o) => o.id === id))
    .filter((o) => o !== undefined);
  const label = (sourceId: string) => result.sources.find((s) => s.id === sourceId)?.label ?? "Supplied text";

  return (
    <div className="space-y-6">
      <Panel>
        <PanelTitle>Overall compliance assessment</PanelTitle>
        <OverallBadge value={result.overall} />
        <p className="mt-4 max-w-3xl leading-relaxed">{result.overall_summary}</p>
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile label="Identified conflicts" value={stats.direct} tone="text-critical" />
          <Tile label="Potential conflicts" value={stats.potential} tone="text-high" />
          <Tile label="Apparent conflicts" value={stats.apparent} tone="text-medium" />
          <Tile label="Unresolved questions" value={result.unresolved_questions.length} tone="text-primary-glow" />
        </div>
      </Panel>

      <Panel>
        <PanelTitle hint="Open a row to see the explanation, the statutory wording it rests on, its evidence status and the recommended solution.">
          Conflict matrix
        </PanelTitle>
        <ConflictMatrix
          jurisdictionA={record.jurisdiction_a}
          jurisdictionB={record.jurisdiction_b}
          result={result}
          {...(changes ? { changes } : {})}
        />
      </Panel>

      {unaddressed.length > 0 ? (
        <Panel className="border-high/40">
          <PanelTitle hint="These binding duties were found in the supplied text but no matrix row deals with them. They still apply.">
            <span className="flex items-center gap-2 text-high">
              <AlertTriangle className="size-5" /> Mandatory obligations not covered by the matrix
            </span>
          </PanelTitle>
          <ul className="space-y-2">
            {unaddressed.map((o) => (
              <Reference key={o.id} obligation={o} sourceLabel={label(o.source_id)} />
            ))}
          </ul>
        </Panel>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <PanelTitle>
            <span className="flex items-center gap-2">
              <Wrench className="size-5 text-primary-glow" /> Technical recommendations
            </span>
          </PanelTitle>
          {recommended.length ? (
            <ul className="space-y-3">
              {recommended.map((r) => (
                <li key={r.id} className="rounded-lg border border-border bg-background/40 p-3 text-sm">
                  <p className="font-medium">
                    <span className="font-mono text-xs text-muted-foreground">{r.id}</span> {r.requirement}
                  </p>
                  <p className="mt-1 leading-relaxed text-muted-foreground">{r.solution?.summary}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No workaround was recommended for this analysis.</p>
          )}
          {result.rows.some((r) => r.solution_withheld_reason) ? (
            <p className="mt-3 flex gap-2 text-sm text-critical">
              <ShieldX className="mt-0.5 size-4 shrink-0" />
              <span>At least one proposed workaround was withheld because it would weaken a mandatory right. See the matrix row for the reason.</span>
            </p>
          ) : null}
        </Panel>

        <Panel>
          <PanelTitle>
            <span className="flex items-center gap-2">
              <CircleHelp className="size-5 text-primary-glow" /> Unresolved legal questions
            </span>
          </PanelTitle>
          {result.unresolved_questions.length ? (
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
              {result.unresolved_questions.map((q, i) => (
                <li key={i}>{q}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">None were raised.</p>
          )}
          {result.evidence_gaps.length ? (
            <>
              <h3 className="mt-5 text-sm font-semibold">What the supplied text does not cover</h3>
              <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
                {result.evidence_gaps.map((g, i) => (
                  <li key={i}>{g}</li>
                ))}
              </ul>
            </>
          ) : null}
        </Panel>
      </div>

      <Panel>
        <PanelTitle hint="Each quote below was found word for word in the legal text supplied to this analysis.">
          <span className="flex items-center gap-2">
            <FileSearch className="size-5 text-primary-glow" /> Evidence and citation references
          </span>
        </PanelTitle>
        {verified.length ? (
          <ul className="grid gap-2 lg:grid-cols-2">
            {verified.map((o) => (
              <Reference key={o.id} obligation={o} sourceLabel={label(o.source_id)} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-high">No obligation could be traced to the supplied text. Evidence is insufficient.</p>
        )}
        {withheld.length ? (
          <div className="mt-5 rounded-xl border border-critical/30 bg-critical/5 p-4">
            <h3 className="text-sm font-semibold text-critical">Claims withheld: wording not found in the supplied text</h3>
            <p className="mt-1 text-sm text-muted-foreground">These were left out of the analysis rather than relied on.</p>
            <ul className="mt-3 space-y-2 text-sm">
              {withheld.map((o) => (
                <li key={o.id} className="font-mono text-[13px] text-muted-foreground">
                  {o.citation}: “{o.quote}”
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Panel>

      <Disclaimer />
    </div>
  );
}
