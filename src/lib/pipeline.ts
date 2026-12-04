import type {
  AnalysisInput,
  AnalysisResult,
  Mapping,
  Obligation,
  RawRow,
  Solution,
  ValidationOutput,
} from "./analysis-types";
import { buildSources } from "./analysis-types";
import { assembleResult, emptyValidation } from "./evidence";

export const AGENTS = [
  { key: "research", name: "Legal Research Agent", task: "Extracts obligations and checks each quote against the supplied text" },
  { key: "mapping", name: "Regulatory Mapping Agent", task: "Maps the feature against each jurisdiction's requirements" },
  { key: "conflict", name: "Conflict Detection Agent", task: "Separates direct conflicts from apparent and potential ones" },
  { key: "solution", name: "Technical Solution Agent", task: "Designs workarounds that keep every mandatory right intact" },
  { key: "validation", name: "Compliance Validation Agent", task: "Re-checks every claim and rejects unsafe recommendations" },
] as const;

export type AgentKey = (typeof AGENTS)[number]["key"];
export type AgentState = "waiting" | "running" | "done" | "skipped" | "failed";

type Step<T> = { ok: true; data: T } | { ok: false; error: string };

type Feature = { name: string; description: string; jurisdiction_a: string; jurisdiction_b: string };

export type PipelineApi = {
  research: (a: { data: { input: AnalysisInput } }) => Promise<Step<{ obligations: Obligation[]; evidence_gaps: string[] }>>;
  mapping: (a: { data: { feature: Feature; obligations: Obligation[] } }) => Promise<Step<{ mappings: Mapping[] }>>;
  conflict: (a: {
    data: { feature: Feature; obligations: Obligation[]; mappings: Mapping[]; previous_rows: { id: string; requirement: string }[] };
  }) => Promise<Step<{ rows: RawRow[] }>>;
  solution: (a: { data: { feature: Feature; obligations: Obligation[]; rows: RawRow[] } }) => Promise<Step<{ solutions: Solution[] }>>;
  validation: (a: {
    data: { input: AnalysisInput; obligations: Obligation[]; rows: RawRow[]; solutions: Solution[] };
  }) => Promise<Step<ValidationOutput>>;
};

export class PipelineError extends Error {
  constructor(
    public agent: AgentKey,
    message: string,
  ) {
    super(message);
  }
}

/** Runs the five agents in order and assembles the evidence-checked result. */
export async function runPipeline(
  input: AnalysisInput,
  api: PipelineApi,
  onState: (agent: AgentKey, state: AgentState) => void,
  previousRows: { id: string; requirement: string }[] = [],
): Promise<AnalysisResult> {
  const sources = buildSources(input);
  const feature: Feature = {
    name: input.feature_name,
    description: input.feature_description,
    jurisdiction_a: input.jurisdiction_a,
    jurisdiction_b: input.jurisdiction_b,
  };

  async function step<T>(agent: AgentKey, call: () => Promise<Step<T>>): Promise<T> {
    onState(agent, "running");
    let result: Step<T>;
    try {
      result = await call();
    } catch {
      onState(agent, "failed");
      throw new PipelineError(agent, "The connection was lost during this step. Your inputs are kept; please try again.");
    }
    if (!result.ok) {
      onState(agent, "failed");
      throw new PipelineError(agent, result.error);
    }
    onState(agent, "done");
    return result.data;
  }

  const research = await step("research", () => api.research({ data: { input } }));
  const verified = research.obligations.filter((o) => o.verified);

  // Nothing in the supplied text could be verified: stop and say so rather than guess.
  if (verified.length === 0) {
    for (const a of ["mapping", "conflict", "solution", "validation"] as const) onState(a, "skipped");
    return assembleResult({
      sources,
      obligations: research.obligations,
      evidenceGaps: research.evidence_gaps,
      rows: [],
      solutions: [],
      validation: emptyValidation(
        "insufficient_evidence",
        "No legal obligation could be traced word for word to the supplied text, so no conflict assessment was made. Supply the operative statutory wording and run the analysis again. This is a compliance-engineering draft, not legal advice.",
      ),
    });
  }

  const { mappings } = await step("mapping", () => api.mapping({ data: { feature, obligations: verified } }));
  const { rows } = await step("conflict", () =>
    api.conflict({ data: { feature, obligations: verified, mappings, previous_rows: previousRows } }),
  );

  let solutions: Solution[] = [];
  if (rows.some((r) => r.conflict !== "none")) {
    solutions = (await step("solution", () => api.solution({ data: { feature, obligations: verified, rows } }))).solutions;
  } else {
    onState("solution", "skipped");
  }

  const validation = await step("validation", () =>
    api.validation({ data: { input, obligations: verified, rows, solutions } }),
  );

  return assembleResult({
    sources,
    obligations: research.obligations,
    evidenceGaps: research.evidence_gaps,
    rows,
    solutions,
    validation,
  });
}
