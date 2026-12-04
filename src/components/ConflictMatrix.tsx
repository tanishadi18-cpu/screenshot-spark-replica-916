import { ChevronDown, Quote, ShieldCheck, ShieldX, Wrench } from "lucide-react";
import { Fragment, useState } from "react";

import { ConflictBadge, EvidenceBadge, SeverityBadge } from "@/components/bits";
import type { AnalysisResult, MatrixRow, Obligation } from "@/lib/analysis-types";
import type { RowChange } from "@/lib/evidence";
import { cn } from "@/lib/utils";

const CHANGE_LABEL: Record<RowChange, string> = {
  new: "New after amendment",
  changed: "Changed",
  unchanged: "Unchanged",
  removed: "Removed",
};
const CHANGE_STYLE: Record<RowChange, string> = {
  new: "border-primary/50 bg-primary/15 text-primary-glow",
  changed: "border-medium/40 bg-medium/10 text-medium",
  unchanged: "border-border bg-muted/40 text-muted-foreground",
  removed: "border-critical/40 bg-critical/15 text-critical",
};

export function ChangeBadge({ value }: { value: RowChange }) {
  return (
    <span className={cn("inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium", CHANGE_STYLE[value])}>
      {CHANGE_LABEL[value]}
    </span>
  );
}

export function Reference({ obligation, sourceLabel }: { obligation: Obligation; sourceLabel: string }) {
  return (
    <li className="rounded-lg border border-border bg-background/40 p-3">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <span className="font-mono text-primary-glow">{obligation.id}</span>
        <span className="font-medium text-foreground">{obligation.citation}</span>
        <span>· {sourceLabel}</span>
      </p>
      <p className="mt-2 flex gap-2 font-mono text-[13px] leading-relaxed text-foreground/90">
        <Quote className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
        <span>{obligation.quote}</span>
      </p>
    </li>
  );
}

function RowDetail({ row, result }: { row: MatrixRow; result: AnalysisResult }) {
  const obligations = row.obligation_ids
    .map((id) => result.obligations.find((o) => o.id === id))
    .filter((o): o is Obligation => o !== undefined);
  const label = (o: Obligation) => result.sources.find((s) => s.id === o.source_id)?.label ?? "Supplied text";
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-4">
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Conflict explanation</h4>
          <p className="mt-1.5 text-sm leading-relaxed">{row.explanation}</p>
        </div>
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Evidence status</h4>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <EvidenceBadge value={row.evidence} />
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">{row.evidence_note}</p>
        </div>
        <div>
          <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Wrench className="size-3.5" /> Recommended solution
          </h4>
          {row.solution ? (
            <div className="mt-1.5 space-y-2 text-sm leading-relaxed">
              <p>{row.solution.summary}</p>
              <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
                {row.solution.implementation_steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
              <p className="flex gap-2 rounded-lg border border-success/30 bg-success/5 p-2.5 text-success">
                <ShieldCheck className="mt-0.5 size-4 shrink-0" />
                <span>{row.solution.rights_preserved}</span>
              </p>
            </div>
          ) : row.solution_withheld_reason ? (
            <p className="mt-1.5 flex gap-2 rounded-lg border border-critical/30 bg-critical/5 p-2.5 text-sm text-critical">
              <ShieldX className="mt-0.5 size-4 shrink-0" />
              <span>{row.solution_withheld_reason}</span>
            </p>
          ) : (
            <p className="mt-1.5 text-sm text-muted-foreground">
              {row.conflict === "none" ? "No workaround is needed for this row." : "No workaround was proposed. Refer this row to qualified counsel."}
            </p>
          )}
        </div>
      </div>
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Supporting statutory references</h4>
        {obligations.length ? (
          <ul className="mt-1.5 space-y-2">
            {obligations.map((o) => (
              <Reference key={o.id} obligation={o} sourceLabel={label(o)} />
            ))}
          </ul>
        ) : (
          <p className="mt-1.5 text-sm text-high">No supplied provision supports this row. Evidence is insufficient.</p>
        )}
      </div>
    </div>
  );
}

type Props = {
  jurisdictionA: string;
  jurisdictionB: string;
  result: AnalysisResult;
  changes?: Map<string, RowChange>;
};

export function ConflictMatrix({ jurisdictionA, jurisdictionB, result, changes }: Props) {
  const [open, setOpen] = useState<Set<string>>(() => new Set(result.rows[0] ? [result.rows[0].id] : []));
  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  if (result.rows.length === 0) {
    return (
      <p className="rounded-xl border border-high/30 bg-high/5 p-4 text-sm text-high">
        No conflict matrix was produced because the supplied legal text did not contain enough verifiable evidence.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full min-w-[820px] border-collapse text-left text-sm">
        <thead className="bg-background/60 text-xs uppercase tracking-wider text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Requirement</th>
            <th scope="col" className="px-4 py-3 font-medium">
              <span className="block text-[10px] text-primary-glow">Jurisdiction A</span>
              <span className="normal-case tracking-normal">{jurisdictionA}</span>
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              <span className="block text-[10px] text-primary-glow">Jurisdiction B</span>
              <span className="normal-case tracking-normal">{jurisdictionB}</span>
            </th>
            <th scope="col" className="px-4 py-3 font-medium">Conflict</th>
            <th scope="col" className="px-4 py-3 font-medium">Severity</th>
            <th scope="col" className="px-2 py-3"><span className="sr-only">Details</span></th>
          </tr>
        </thead>
        <tbody>
          {result.rows.map((row) => {
            const isOpen = open.has(row.id);
            const change = changes?.get(row.id);
            return (
              <Fragment key={row.id}>
                <tr className={cn("border-t border-border align-top transition-colors hover:bg-accent/20", isOpen && "bg-accent/15")}>
                  <th scope="row" className="px-4 py-4 font-medium">
                    <span className="font-mono text-xs text-muted-foreground">{row.id}</span>
                    <span className="mt-0.5 block">{row.requirement}</span>
                    {change && change !== "unchanged" ? <span className="mt-2 block"><ChangeBadge value={change} /></span> : null}
                  </th>
                  <td className="px-4 py-4 text-muted-foreground">{row.position_a}</td>
                  <td className="px-4 py-4 text-muted-foreground">{row.position_b}</td>
                  <td className="px-4 py-4"><ConflictBadge value={row.conflict} /></td>
                  <td className="px-4 py-4"><SeverityBadge value={row.severity} /></td>
                  <td className="px-2 py-3">
                    <button
                      type="button"
                      onClick={() => toggle(row.id)}
                      aria-expanded={isOpen}
                      aria-label={`${isOpen ? "Hide" : "Show"} details for ${row.requirement}`}
                      className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <ChevronDown className={cn("size-4 transition-transform", isOpen && "rotate-180")} />
                    </button>
                  </td>
                </tr>
                {isOpen ? (
                  <tr className="border-t border-border/60 bg-background/30">
                    <td colSpan={6} className="px-4 py-5">
                      <RowDetail row={row} result={result} />
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
