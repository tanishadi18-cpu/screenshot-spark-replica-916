import { describe, expect, it } from "vitest";

import type { Obligation, RawRow, Solution, Source, ValidationOutput } from "@/lib/analysis-types";
import { DEMO_ANALYSIS } from "@/lib/demo-data";
import { assembleResult, diffRows, quoteAppearsIn, verifyObligations } from "@/lib/evidence";

const sources: Source[] = [
  { id: "A", label: "A", jurisdiction: "A", text: "Art. 5. The controller shall erase personal data\n without undue delay." },
  { id: "B", label: "B", jurisdiction: "B", text: "S. 9. An entity shall retain every record for seven years." },
];

const ob = (id: string, j: "A" | "B", verified: boolean, mandatory = true): Obligation => ({
  id,
  source_id: j,
  jurisdiction: j,
  citation: "x",
  quote: "q",
  summary: "s",
  kind: "requirement",
  mandatory,
  verified,
});

const row = (over: Partial<RawRow> = {}): RawRow => ({
  id: "R1",
  requirement: "Retention",
  position_a: "erase",
  position_b: "retain",
  conflict: "direct",
  severity: "critical",
  explanation: "e",
  obligation_ids: ["O1", "O2"],
  ...over,
});

const solution: Solution = { row_id: "R1", summary: "s", implementation_steps: ["a"], rights_preserved: "all" };

const validation = (over: Partial<ValidationOutput["row_checks"][number]> = {}): ValidationOutput => ({
  row_checks: [{ row_id: "R1", support: "supported", note: "", solution_verdict: "acceptable", solution_note: "", ...over }],
  unresolved_questions: [],
  overall: "conflicts_resolvable",
  overall_summary: "",
});

const assemble = (obligations: Obligation[], rows: RawRow[], v: ValidationOutput, solutions = [solution]) =>
  assembleResult({ sources, obligations, evidenceGaps: [], rows, solutions, validation: v });

describe("citations must come from the supplied text", () => {
  it("accepts a quote that appears word for word, ignoring line breaks and case", () => {
    expect(quoteAppearsIn("the controller shall erase personal data without undue delay", sources[0]!.text)).toBe(true);
  });

  it("rejects a quote that is not in the supplied text", () => {
    expect(quoteAppearsIn("The controller shall erase personal data within 30 days.", sources[0]!.text)).toBe(false);
  });

  it("marks an invented obligation as unverified and drops one citing an unknown source", () => {
    const out = verifyObligations(
      [
        { id: "O1", source_id: "A", citation: "Art. 5", quote: "The controller shall erase personal data", summary: "", kind: "requirement", mandatory: true },
        { id: "O2", source_id: "B", citation: "S. 10", quote: "An entity shall retain every record for ten years.", summary: "", kind: "requirement", mandatory: true },
        { id: "O3", source_id: "Z", citation: "S. 1", quote: "An entity shall retain every record", summary: "", kind: "requirement", mandatory: true },
      ],
      sources,
    );
    expect(out.map((o) => [o.id, o.verified])).toEqual([
      ["O1", true],
      ["O2", false],
    ]);
  });

  it("every quote in the demo analysis appears in the demo provisions", () => {
    for (const o of DEMO_ANALYSIS.result.obligations) {
      const text = o.jurisdiction === "A" ? DEMO_ANALYSIS.provision_a : DEMO_ANALYSIS.provision_b;
      expect(quoteAppearsIn(o.quote, text), o.id).toBe(true);
    }
  });
});

describe("evidence rules for matrix rows", () => {
  it("keeps a direct conflict that is verified on both sides", () => {
    const r = assemble([ob("O1", "A", true), ob("O2", "B", true)], [row()], validation()).rows[0]!;
    expect(r.conflict).toBe("direct");
    expect(r.evidence).toBe("verified");
    expect(r.solution).not.toBeNull();
  });

  it("states insufficient evidence and downgrades a direct conflict with no supporting provision", () => {
    const result = assemble([ob("O1", "A", true)], [row({ obligation_ids: ["O9"] })], validation());
    expect(result.rows[0]!.evidence).toBe("insufficient");
    expect(result.rows[0]!.conflict).toBe("potential");
  });

  it("downgrades a direct conflict the validation agent finds unsupported", () => {
    const r = assemble([ob("O1", "A", true), ob("O2", "B", true)], [row()], validation({ support: "unsupported" })).rows[0]!;
    expect(r.evidence).toBe("unsupported");
    expect(r.conflict).toBe("potential");
  });

  it("marks a conflict backed on one side only as partly supported", () => {
    const r = assemble([ob("O1", "A", true), ob("O2", "B", false)], [row()], validation()).rows[0]!;
    expect(r.evidence).toBe("partial");
  });

  it("withholds a workaround that would weaken a mandatory right", () => {
    const r = assemble(
      [ob("O1", "A", true), ob("O2", "B", true)],
      [row()],
      validation({ solution_verdict: "rejected", solution_note: "Delays the erasure right." }),
    ).rows[0]!;
    expect(r.solution).toBeNull();
    expect(r.solution_withheld_reason).toBe("Delays the erasure right.");
  });

  it("lists mandatory obligations the matrix left out instead of dropping them", () => {
    const result = assemble([ob("O1", "A", true), ob("O2", "B", true), ob("O3", "B", true), ob("O4", "B", true, false)], [row()], validation());
    expect(result.unaddressed_mandatory).toEqual(["O3"]);
  });

  it("reports insufficient evidence overall when nothing could be verified", () => {
    const result = assemble([ob("O1", "A", false)], [], validation(), []);
    expect(result.overall).toBe("insufficient_evidence");
  });

  it("does not call conflicts resolvable while a direct conflict has no accepted workaround", () => {
    const result = assemble([ob("O1", "A", true), ob("O2", "B", true)], [row()], validation({ solution_verdict: "rejected" }));
    expect(result.overall).toBe("conflicts_unresolved");
  });
});

describe("amendment comparison", () => {
  it("labels rows as new, changed, unchanged or removed", () => {
    const base = assemble([ob("O1", "A", true), ob("O2", "B", true)], [row(), row({ id: "R2" }), row({ id: "R3" })], validation()).rows;
    const after = assemble(
      [ob("O1", "A", true), ob("O2", "B", true)],
      [row(), row({ id: "R2", severity: "low" }), row({ id: "N1" })],
      validation(),
    ).rows;
    const changes = Object.fromEntries(diffRows(base, after).map((d) => [d.id, d.change]));
    expect(changes).toEqual({ R1: "unchanged", R2: "changed", N1: "new", R3: "removed" });
  });
});
