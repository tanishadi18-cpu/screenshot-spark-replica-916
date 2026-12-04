import type {
  AnalysisResult,
  ConflictKind,
  MatrixRow,
  Obligation,
  Overall,
  RawObligation,
  RawRow,
  Solution,
  Source,
  Stats,
  ValidationOutput,
} from "./analysis-types";

/** Lower-case, collapse whitespace and unify typographic quotes and dashes, so a quote
 * copied by the model matches the supplied text despite formatting differences. */
export function normaliseText(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

const MIN_QUOTE_LENGTH = 12;

/** A quote counts only when it appears word for word in the supplied source text. */
export function quoteAppearsIn(quote: string, sourceText: string): boolean {
  const q = normaliseText(quote);
  if (q.length < MIN_QUOTE_LENGTH) return false;
  return normaliseText(sourceText).includes(q);
}

/** Marks each extracted obligation as verified only if its quote is in its own source. */
export function verifyObligations(raw: RawObligation[], sources: Source[]): Obligation[] {
  const byId = new Map(sources.map((s) => [s.id, s]));
  const out: Obligation[] = [];
  for (const o of raw) {
    const source = byId.get(o.source_id);
    if (!source) continue; // cites a source that was never supplied
    out.push({ ...o, jurisdiction: source.jurisdiction, verified: quoteAppearsIn(o.quote, source.text) });
  }
  return out;
}

export function emptyValidation(overall: Overall, summary: string): ValidationOutput {
  return { row_checks: [], unresolved_questions: [], overall, overall_summary: summary };
}

type AssembleArgs = {
  sources: Source[];
  obligations: Obligation[];
  evidenceGaps: string[];
  rows: RawRow[];
  solutions: Solution[];
  validation: ValidationOutput;
};

/** Combines the agents' outputs into the final result and applies the evidence rules. */
export function assembleResult(args: AssembleArgs): AnalysisResult {
  const { sources, obligations, evidenceGaps, rows, solutions, validation } = args;
  const obligationById = new Map(obligations.map((o) => [o.id, o]));
  const checkByRow = new Map(validation.row_checks.map((c) => [c.row_id, c]));
  const solutionByRow = new Map(solutions.map((s) => [s.row_id, s]));

  const finalRows: MatrixRow[] = rows.map((row) => {
    const cited = row.obligation_ids
      .map((id) => obligationById.get(id))
      .filter((o): o is Obligation => o !== undefined);
    const verified = cited.filter((o) => o.verified);
    const check = checkByRow.get(row.id);
    const isConflict = row.conflict !== "none";
    const hasA = verified.some((o) => o.jurisdiction === "A");
    const hasB = verified.some((o) => o.jurisdiction === "B");

    let evidence: MatrixRow["evidence"];
    let note: string;
    if (cited.length === 0) {
      evidence = "insufficient";
      note = "No supplied provision was cited for this row. Evidence is insufficient.";
    } else if (verified.length === 0) {
      evidence = "unsupported";
      note = "The quoted wording could not be found in the supplied legal text.";
    } else if (check?.support === "unsupported") {
      evidence = "unsupported";
      note = check.note || "The validation agent found this claim is not supported by the supplied text.";
    } else if (isConflict && !(hasA && hasB)) {
      evidence = "partial";
      note = "Verified wording was found for only one of the two jurisdictions.";
    } else if (verified.length < cited.length || check?.support === "partial" || !check) {
      evidence = "partial";
      note = check?.note || "Only part of this claim could be traced to the supplied text.";
    } else {
      evidence = "verified";
      note = check.note || "Every cited quote was found word for word in the supplied text.";
    }

    // A direct conflict must be backed by the supplied text; otherwise it is only potential.
    let conflict: ConflictKind = row.conflict;
    if (conflict === "direct" && (evidence === "unsupported" || evidence === "insufficient")) {
      conflict = "potential";
      note = `Downgraded from a direct conflict. ${note}`;
    }

    const proposed = conflict === "none" ? undefined : solutionByRow.get(row.id);
    let solution: Solution | null = proposed ?? null;
    let withheld: string | null = null;
    if (proposed && check?.solution_verdict === "rejected") {
      solution = null;
      withheld =
        check.solution_note ||
        "The proposed workaround was withheld because it could weaken a mandatory legal right or duty.";
    }

    return {
      ...row,
      conflict,
      severity: conflict === "none" ? "none" : row.severity,
      obligation_ids: cited.map((o) => o.id),
      evidence,
      evidence_note: note,
      solution,
      solution_withheld_reason: withheld,
    };
  });

  const citedIds = new Set(finalRows.flatMap((r) => r.obligation_ids));
  const unaddressed = obligations.filter((o) => o.verified && o.mandatory && !citedIds.has(o.id)).map((o) => o.id);

  const anyVerified = obligations.some((o) => o.verified);
  const openDirect = finalRows.some((r) => r.conflict === "direct" && r.solution === null);
  let overall: Overall = validation.overall;
  if (!anyVerified) overall = "insufficient_evidence";
  else if (openDirect && (overall === "conflicts_resolvable" || overall === "no_conflict")) overall = "conflicts_unresolved";

  return {
    version: 1,
    sources: sources.map((s) => ({ id: s.id, label: s.label, jurisdiction: s.jurisdiction })),
    obligations,
    evidence_gaps: evidenceGaps,
    rows: finalRows,
    unaddressed_mandatory: unaddressed,
    unresolved_questions: validation.unresolved_questions,
    overall,
    overall_summary: validation.overall_summary,
  };
}

export function computeStats(result: AnalysisResult): Stats {
  const stats: Stats = {
    rows: result.rows.length,
    direct: 0,
    apparent: 0,
    potential: 0,
    none: 0,
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    overall: result.overall,
  };
  for (const r of result.rows) {
    stats[r.conflict] += 1;
    if (r.severity !== "none") stats[r.severity] += 1;
  }
  return stats;
}

export type RowChange = "new" | "changed" | "unchanged" | "removed";
export type RowDiff = { id: string; change: RowChange; before: MatrixRow | null; after: MatrixRow | null };
export type ObligationDiff = { added: Obligation[]; removed: Obligation[] };

/** Before-and-after comparison of two conflict matrices, matched by row id. */
export function diffRows(before: MatrixRow[], after: MatrixRow[]): RowDiff[] {
  const beforeById = new Map(before.map((r) => [r.id, r]));
  const afterIds = new Set(after.map((r) => r.id));
  const out: RowDiff[] = after.map((row) => {
    const prev = beforeById.get(row.id) ?? null;
    if (!prev) return { id: row.id, change: "new", before: null, after: row };
    const same =
      prev.conflict === row.conflict &&
      prev.severity === row.severity &&
      normaliseText(prev.position_a) === normaliseText(row.position_a) &&
      normaliseText(prev.position_b) === normaliseText(row.position_b);
    return { id: row.id, change: same ? "unchanged" : "changed", before: prev, after: row };
  });
  for (const row of before) {
    if (!afterIds.has(row.id)) out.push({ id: row.id, change: "removed", before: row, after: null });
  }
  return out;
}

/** Obligations whose quoted wording appears on only one side of an amendment. */
export function diffObligations(before: Obligation[], after: Obligation[]): ObligationDiff {
  const key = (o: Obligation) => `${o.jurisdiction}|${normaliseText(o.quote)}`;
  const beforeKeys = new Set(before.filter((o) => o.verified).map(key));
  const afterKeys = new Set(after.filter((o) => o.verified).map(key));
  return {
    added: after.filter((o) => o.verified && !beforeKeys.has(key(o))),
    removed: before.filter((o) => o.verified && !afterKeys.has(key(o))),
  };
}
