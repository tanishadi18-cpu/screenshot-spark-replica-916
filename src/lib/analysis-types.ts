import { z } from "zod";

/** Size limits for everything a visitor can submit. */
export const LIMITS = {
  name: 200,
  description: 6000,
  jurisdiction: 200,
  provision: 20000,
  docText: 20000,
  docs: 3,
} as const;

export const jurisdictionKey = z.enum(["A", "B"]);
export type JurisdictionKey = z.infer<typeof jurisdictionKey>;

export const supportingDocSchema = z.object({
  name: z.string().trim().min(1).max(200),
  jurisdiction: jurisdictionKey,
  text: z.string().trim().min(1).max(LIMITS.docText),
});
export type SupportingDoc = z.infer<typeof supportingDocSchema>;

export const analysisInputSchema = z.object({
  feature_name: z.string().trim().min(1).max(LIMITS.name),
  feature_description: z.string().trim().min(1).max(LIMITS.description),
  jurisdiction_a: z.string().trim().min(1).max(LIMITS.jurisdiction),
  jurisdiction_b: z.string().trim().min(1).max(LIMITS.jurisdiction),
  provision_a: z.string().trim().min(1).max(LIMITS.provision),
  provision_b: z.string().trim().min(1).max(LIMITS.provision),
  supporting_docs: z.array(supportingDocSchema).max(LIMITS.docs),
});
export type AnalysisInput = z.infer<typeof analysisInputSchema>;

export type Source = { id: string; label: string; jurisdiction: JurisdictionKey; text: string };

/** The supplied legal corpus: the only text any legal claim may rest on. */
export function buildSources(input: AnalysisInput): Source[] {
  return [
    { id: "A", label: `${input.jurisdiction_a}: supplied provision`, jurisdiction: "A", text: input.provision_a },
    { id: "B", label: `${input.jurisdiction_b}: supplied provision`, jurisdiction: "B", text: input.provision_b },
    ...input.supporting_docs.map((d, i): Source => ({
      id: `D${i + 1}`,
      label: `${d.jurisdiction === "A" ? input.jurisdiction_a : input.jurisdiction_b}: ${d.name}`,
      jurisdiction: d.jurisdiction,
      text: d.text,
    })),
  ];
}

// ---- Agent 1: legal research ----
export const obligationKind = z.enum(["requirement", "prohibition", "right", "deadline", "permission", "exception"]);
export const rawObligationSchema = z.object({
  id: z.string(),
  source_id: z.string(),
  citation: z.string(),
  quote: z.string(),
  summary: z.string(),
  kind: obligationKind,
  mandatory: z.boolean(),
});
export const researchOutputSchema = z.object({
  obligations: z.array(rawObligationSchema),
  evidence_gaps: z.array(z.string()),
});
export type RawObligation = z.infer<typeof rawObligationSchema>;

export const obligationSchema = rawObligationSchema.extend({
  jurisdiction: jurisdictionKey,
  verified: z.boolean(),
});
export type Obligation = z.infer<typeof obligationSchema>;

// ---- Agent 2: regulatory mapping ----
export const mappingSchema = z.object({
  id: z.string(),
  requirement: z.string(),
  feature_aspect: z.string(),
  obligation_ids: z.array(z.string()),
  position_a: z.string(),
  position_b: z.string(),
});
export const mappingOutputSchema = z.object({ mappings: z.array(mappingSchema) });
export type Mapping = z.infer<typeof mappingSchema>;

// ---- Agent 3: conflict detection ----
export const conflictKind = z.enum(["direct", "apparent", "potential", "none"]);
export const severityLevel = z.enum(["critical", "high", "medium", "low", "none"]);
export type ConflictKind = z.infer<typeof conflictKind>;
export type Severity = z.infer<typeof severityLevel>;

export const rawRowSchema = z.object({
  id: z.string(),
  requirement: z.string(),
  position_a: z.string(),
  position_b: z.string(),
  conflict: conflictKind,
  severity: severityLevel,
  explanation: z.string(),
  obligation_ids: z.array(z.string()),
});
export const conflictOutputSchema = z.object({ rows: z.array(rawRowSchema) });
export type RawRow = z.infer<typeof rawRowSchema>;

// ---- Agent 4: technical solutions ----
export const solutionSchema = z.object({
  row_id: z.string(),
  summary: z.string(),
  implementation_steps: z.array(z.string()),
  rights_preserved: z.string(),
});
export const solutionOutputSchema = z.object({ solutions: z.array(solutionSchema) });
export type Solution = z.infer<typeof solutionSchema>;

// ---- Agent 5: compliance validation ----
export const supportLevel = z.enum(["supported", "partial", "unsupported"]);
export const solutionVerdict = z.enum(["acceptable", "rejected", "not_applicable"]);
export const overallAssessment = z.enum([
  "no_conflict",
  "conflicts_resolvable",
  "conflicts_unresolved",
  "insufficient_evidence",
]);
export type Overall = z.infer<typeof overallAssessment>;

export const rowCheckSchema = z.object({
  row_id: z.string(),
  support: supportLevel,
  note: z.string(),
  solution_verdict: solutionVerdict,
  solution_note: z.string(),
});
export const validationOutputSchema = z.object({
  row_checks: z.array(rowCheckSchema),
  unresolved_questions: z.array(z.string()),
  overall: overallAssessment,
  overall_summary: z.string(),
});
export type ValidationOutput = z.infer<typeof validationOutputSchema>;

// ---- Final result ----
export const evidenceStatus = z.enum(["verified", "partial", "unsupported", "insufficient"]);
export type EvidenceStatus = z.infer<typeof evidenceStatus>;

export const matrixRowSchema = rawRowSchema.extend({
  evidence: evidenceStatus,
  evidence_note: z.string(),
  solution: solutionSchema.nullable(),
  solution_withheld_reason: z.string().nullable(),
});
export type MatrixRow = z.infer<typeof matrixRowSchema>;

export const analysisResultSchema = z.object({
  version: z.literal(1),
  sources: z.array(z.object({ id: z.string(), label: z.string(), jurisdiction: jurisdictionKey })),
  obligations: z.array(obligationSchema),
  evidence_gaps: z.array(z.string()),
  rows: z.array(matrixRowSchema),
  unaddressed_mandatory: z.array(z.string()),
  unresolved_questions: z.array(z.string()),
  overall: overallAssessment,
  overall_summary: z.string(),
});
export type AnalysisResult = z.infer<typeof analysisResultSchema>;

export const DEMO_ID = "demo";

export const amendmentSchema = z.object({
  /** The analysis this amendment was simulated on: a saved analysis id, or the built-in demo. */
  base_id: z.union([z.uuid(), z.literal(DEMO_ID)]),
  target: jurisdictionKey,
  title: z.string().trim().min(1).max(200),
  text: z.string().trim().min(1).max(LIMITS.provision),
});
export type Amendment = z.infer<typeof amendmentSchema>;

export type Stats = {
  rows: number;
  direct: number;
  apparent: number;
  potential: number;
  none: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  overall: Overall;
};

export type AnalysisSummary = {
  id: string;
  created_at: string;
  feature_name: string;
  jurisdiction_a: string;
  jurisdiction_b: string;
  parent_id: string | null;
  amendment_title: string | null;
  stats: Stats;
  demo: boolean;
};

export type AnalysisRecord = AnalysisInput & {
  id: string;
  created_at: string;
  parent_id: string | null;
  amendment: Amendment | null;
  result: AnalysisResult;
  demo: boolean;
};
