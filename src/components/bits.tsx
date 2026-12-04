import { FlaskConical, ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";

import type { ConflictKind, EvidenceStatus, Overall, Severity } from "@/lib/analysis-types";
import { CONFLICT_LABEL, EVIDENCE_LABEL, OVERALL_LABEL, SEVERITY_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex animate-rise flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary-glow">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2 print:hidden">{actions}</div> : null}
    </div>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn("glass animate-rise rounded-2xl p-5 sm:p-6", className)}>{children}</section>;
}

export function PanelTitle({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-lg font-semibold">{children}</h2>
      {hint ? <p className="mt-1 text-sm text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

const pill = "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium";

const CONFLICT_STYLE: Record<ConflictKind, string> = {
  direct: "border-critical/40 bg-critical/15 text-critical",
  apparent: "border-medium/40 bg-medium/10 text-medium",
  potential: "border-high/40 bg-high/10 text-high",
  none: "border-success/40 bg-success/10 text-success",
};
const SEVERITY_STYLE: Record<Severity, string> = {
  critical: "border-critical/40 bg-critical/15 text-critical",
  high: "border-high/40 bg-high/10 text-high",
  medium: "border-medium/40 bg-medium/10 text-medium",
  low: "border-low/40 bg-low/10 text-low",
  none: "border-border bg-muted/40 text-muted-foreground",
};
const EVIDENCE_STYLE: Record<EvidenceStatus, string> = {
  verified: "border-success/40 bg-success/10 text-success",
  partial: "border-medium/40 bg-medium/10 text-medium",
  unsupported: "border-critical/40 bg-critical/15 text-critical",
  insufficient: "border-high/40 bg-high/10 text-high",
};
const OVERALL_STYLE: Record<Overall, string> = {
  no_conflict: "border-success/40 bg-success/10 text-success",
  conflicts_resolvable: "border-medium/40 bg-medium/10 text-medium",
  conflicts_unresolved: "border-critical/40 bg-critical/15 text-critical",
  insufficient_evidence: "border-high/40 bg-high/10 text-high",
};

export const ConflictBadge = ({ value }: { value: ConflictKind }) => <span className={cn(pill, CONFLICT_STYLE[value])}>{CONFLICT_LABEL[value]}</span>;
export const SeverityBadge = ({ value }: { value: Severity }) => <span className={cn(pill, SEVERITY_STYLE[value])}>{SEVERITY_LABEL[value]}</span>;
export const EvidenceBadge = ({ value }: { value: EvidenceStatus }) => <span className={cn(pill, EVIDENCE_STYLE[value])}>{EVIDENCE_LABEL[value]}</span>;
export const OverallBadge = ({ value }: { value: Overall }) => <span className={cn(pill, "px-3 py-1 text-sm", OVERALL_STYLE[value])}>{OVERALL_LABEL[value]}</span>;

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span className={cn(pill, "border-primary/50 bg-primary/15 text-primary-glow", className)}>
      <FlaskConical className="size-3" />
      Demo data
    </span>
  );
}

export function Disclaimer({ className }: { className?: string }) {
  return (
    <p className={cn("flex items-start gap-2 rounded-xl border border-border bg-background/40 p-3 text-sm text-muted-foreground", className)}>
      <ShieldAlert className="mt-0.5 size-4 shrink-0 text-primary-glow" />
      <span>
        This is a compliance-engineering draft, not formal legal advice. Every claim is traced to the legal text you supplied; where that text is silent, the report says the evidence is insufficient.
      </span>
    </p>
  );
}
