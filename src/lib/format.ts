import type { ConflictKind, EvidenceStatus, Overall, Severity } from "./analysis-types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Fixed UTC format so the server and the browser render the same text. */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()] ?? ""} ${d.getUTCFullYear()}, ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}

export const CONFLICT_LABEL: Record<ConflictKind, string> = {
  direct: "Direct conflict",
  apparent: "Apparent conflict",
  potential: "Potential conflict",
  none: "No conflict",
};

export const SEVERITY_LABEL: Record<Severity, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
  none: "None",
};

export const EVIDENCE_LABEL: Record<EvidenceStatus, string> = {
  verified: "Verified in source",
  partial: "Partly supported",
  unsupported: "Unsupported",
  insufficient: "Insufficient evidence",
};

export const OVERALL_LABEL: Record<Overall, string> = {
  no_conflict: "No conflict found",
  conflicts_resolvable: "Conflicts found, workarounds available",
  conflicts_unresolved: "Unresolved conflicts",
  insufficient_evidence: "Insufficient evidence",
};
