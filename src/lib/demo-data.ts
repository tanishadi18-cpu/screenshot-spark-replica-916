import { DEMO_ID, type AnalysisRecord, type AnalysisSummary } from "./analysis-types";
import { computeStats } from "./evidence";

/** Demo data. Jurisdiction A uses shortened excerpts of a real regulation; Jurisdiction B is a
 * fictional statute written for this demo, so no real citation is invented. */
export const DEMO_PROVISION_A = `Article 17(1). The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her without undue delay and the controller shall have the obligation to erase personal data without undue delay where one of the following grounds applies: (a) the personal data are no longer necessary in relation to the purposes for which they were collected or otherwise processed.

Article 17(3). Paragraphs 1 and 2 shall not apply to the extent that processing is necessary: (b) for compliance with a legal obligation which requires processing by Union or Member State law to which the controller is subject.

Article 33(1). In the case of a personal data breach, the controller shall without undue delay and, where feasible, not later than 72 hours after having become aware of it, notify the personal data breach to the supervisory authority.`;

export const DEMO_PROVISION_B = `Section 12. A regulated entity shall retain every customer transaction record, including the identity of the customer, in unaltered and readable form for a period of not less than seven years from the date of the transaction.

Section 14. A regulated entity shall not delete, anonymise or alter a retained record before the end of the retention period.

Section 21. A regulated entity shall notify the Financial Records Authority of any unauthorised access to retained records within seven days of discovering it.`;

export const DEMO_AMENDED_PROVISION_B = `Section 12. A regulated entity shall retain every customer transaction record, including the identity of the customer, in unaltered and readable form for a period of not less than ten years from the date of the transaction.

Section 14. A regulated entity shall not delete, anonymise or alter a retained record before the end of the retention period.

Section 21. A regulated entity shall notify the Financial Records Authority of any unauthorised access to retained records within 24 hours of discovering it.

Section 22. A regulated entity shall not disclose the existence of unauthorised access to any other authority until the Financial Records Authority has acknowledged the notification.`;

export const DEMO_INPUT = {
  feature_name: "Unified Customer Ledger",
  feature_description:
    "A single global, append-only ledger that stores every customer transaction together with the customer's identity. One deletion workflow handles all erasure requests, and one incident-response runbook handles all security incidents, regardless of where the customer or the operating entity is located.",
  jurisdiction_a: "European Union (GDPR, demo excerpt)",
  jurisdiction_b: "Republic of Meridia (fictional demo statute)",
  provision_a: DEMO_PROVISION_A,
  provision_b: DEMO_PROVISION_B,
  supporting_docs: [],
};

export const DEMO_ANALYSIS: AnalysisRecord = {
  ...DEMO_INPUT,
  id: DEMO_ID,
  created_at: "2026-12-01T09:00:00.000Z",
  parent_id: null,
  amendment: null,
  demo: true,
  result: {
    version: 1,
    sources: [
      { id: "A", label: "European Union (GDPR, demo excerpt): supplied provision", jurisdiction: "A" },
      { id: "B", label: "Republic of Meridia (fictional demo statute): supplied provision", jurisdiction: "B" },
    ],
    obligations: [
      {
        id: "O1",
        source_id: "A",
        jurisdiction: "A",
        citation: "Article 17(1)",
        quote:
          "The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her without undue delay",
        summary: "A person can require the controller to erase their personal data without undue delay.",
        kind: "right",
        mandatory: true,
        verified: true,
      },
      {
        id: "O2",
        source_id: "A",
        jurisdiction: "A",
        citation: "Article 17(1)(a)",
        quote:
          "the controller shall have the obligation to erase personal data without undue delay where one of the following grounds applies: (a) the personal data are no longer necessary in relation to the purposes for which they were collected or otherwise processed.",
        summary: "The controller must erase personal data that is no longer needed for its original purpose.",
        kind: "requirement",
        mandatory: true,
        verified: true,
      },
      {
        id: "O3",
        source_id: "A",
        jurisdiction: "A",
        citation: "Article 17(3)(b)",
        quote:
          "for compliance with a legal obligation which requires processing by Union or Member State law to which the controller is subject.",
        summary: "The erasure duty does not apply where Union or Member State law requires the data to be processed.",
        kind: "exception",
        mandatory: false,
        verified: true,
      },
      {
        id: "O4",
        source_id: "A",
        jurisdiction: "A",
        citation: "Article 33(1)",
        quote:
          "not later than 72 hours after having become aware of it, notify the personal data breach to the supervisory authority.",
        summary: "A personal data breach must be reported to the supervisory authority within 72 hours where feasible.",
        kind: "deadline",
        mandatory: true,
        verified: true,
      },
      {
        id: "O5",
        source_id: "B",
        jurisdiction: "B",
        citation: "Section 12",
        quote:
          "A regulated entity shall retain every customer transaction record, including the identity of the customer, in unaltered and readable form for a period of not less than seven years from the date of the transaction.",
        summary: "Transaction records, including customer identity, must be kept unaltered for at least seven years.",
        kind: "requirement",
        mandatory: true,
        verified: true,
      },
      {
        id: "O6",
        source_id: "B",
        jurisdiction: "B",
        citation: "Section 14",
        quote: "A regulated entity shall not delete, anonymise or alter a retained record before the end of the retention period.",
        summary: "Retained records must not be deleted, anonymised or altered during the retention period.",
        kind: "prohibition",
        mandatory: true,
        verified: true,
      },
      {
        id: "O7",
        source_id: "B",
        jurisdiction: "B",
        citation: "Section 21",
        quote:
          "A regulated entity shall notify the Financial Records Authority of any unauthorised access to retained records within seven days of discovering it.",
        summary: "Unauthorised access to retained records must be reported to the Financial Records Authority within seven days.",
        kind: "deadline",
        mandatory: true,
        verified: true,
      },
    ],
    evidence_gaps: [
      "The territorial scope of each law is not in the supplied text, so it is unknown which customers and entities each one covers.",
      "No definition of 'erasure', 'regulated entity' or 'customer transaction record' was supplied.",
      "The supplied Meridia text contains no exception for erasure duties imposed by another jurisdiction.",
    ],
    rows: [
      {
        id: "R1",
        requirement: "Erasure on request versus mandatory retention",
        position_a:
          "Personal data must be erased without undue delay when the person asks and the data is no longer necessary (O1, O2).",
        position_b:
          "Every transaction record, including the customer's identity, must be kept unaltered for at least seven years and must not be deleted (O5, O6).",
        conflict: "direct",
        severity: "critical",
        explanation:
          "For a record covered by both laws, erasing it breaches O5 and O6, and keeping it breaches O1 and O2. The exception in O3 only covers obligations under Union or Member State law, and the supplied text does not show Meridia's law to be either, so the exception does not resolve the conflict.",
        obligation_ids: ["O1", "O2", "O3", "O5", "O6"],
        evidence: "verified",
        evidence_note: "Every cited quote was found word for word in the supplied text.",
        solution: {
          row_id: "R1",
          summary:
            "Split the single ledger by regulatory scope so that each record is governed by one regime wherever the facts allow. Records that fall under both regimes cannot be handled by an automated rule and must be routed to qualified counsel.",
          implementation_steps: [
            "Tag every ledger record with the regulatory regime or regimes that apply to it at write time.",
            "Store Meridia-regulated records in a separate ledger partition operated by the Meridia entity.",
            "Run erasure requests automatically and without delay for records tagged with Jurisdiction A only.",
            "Block automatic handling for records tagged with both regimes and open a legal-review case within one business day.",
            "Keep an audit log of every erasure decision and its legal basis.",
          ],
          rights_preserved:
            "O1 and O2 are honoured in full for records outside Meridia's scope; O5 and O6 are honoured in full for records inside it. No right or duty is delayed or narrowed for dual-regime records: they are escalated.",
        },
        solution_withheld_reason: null,
      },
      {
        id: "R2",
        requirement: "Breach notification deadline",
        position_a: "Notify the supervisory authority within 72 hours of becoming aware of a personal data breach, where feasible (O4).",
        position_b: "Notify the Financial Records Authority within seven days of discovering unauthorised access (O7).",
        conflict: "apparent",
        severity: "medium",
        explanation:
          "The deadlines differ but do not oppose each other: O4 and O7 name different authorities and both can be met by acting on the shorter clock. A single runbook built around the seven-day window would breach O4.",
        obligation_ids: ["O4", "O7"],
        evidence: "verified",
        evidence_note: "Every cited quote was found word for word in the supplied text.",
        solution: {
          row_id: "R2",
          summary:
            "Run one incident runbook on the stricter 72-hour clock and notify both authorities from it. The seven-day window is treated as an outer limit, never as the working deadline.",
          implementation_steps: [
            "Start a 72-hour countdown the moment an incident is confirmed as involving personal data.",
            "Generate both notifications from the same incident record.",
            "Alert the incident lead at 24 and 48 hours if a notification has not been sent.",
            "Record the time each authority was notified.",
          ],
          rights_preserved: "O4 and O7 are both met in full; neither deadline is extended.",
        },
        solution_withheld_reason: null,
      },
      {
        id: "R3",
        requirement: "Anonymisation as a substitute for deletion",
        position_a: "Erasure is required without undue delay (O1); the supplied text does not say whether anonymisation counts as erasure.",
        position_b: "A retained record must not be anonymised or altered before the retention period ends (O6).",
        conflict: "potential",
        severity: "high",
        explanation:
          "If anonymisation were accepted as erasure under Jurisdiction A, it would still breach O6. Whether it is accepted cannot be decided from the supplied text.",
        obligation_ids: ["O1", "O6"],
        evidence: "partial",
        evidence_note: "The supplied Jurisdiction A text does not define erasure, so this row goes beyond its wording in part.",
        solution: null,
        solution_withheld_reason:
          "A proposal to queue erasure requests until the seven-year period ends was withheld: it would delay the erasure right in O1, which must be honoured without undue delay.",
      },
    ],
    unaddressed_mandatory: [],
    unresolved_questions: [
      "Which law prevails for a record that both jurisdictions cover? The supplied text contains no conflict-of-laws rule.",
      "Does Meridia's law apply to records of customers located in Jurisdiction A?",
      "Does anonymisation satisfy the erasure duty in Jurisdiction A?",
    ],
    overall: "conflicts_unresolved",
    overall_summary:
      "The feature as designed cannot satisfy both jurisdictions for records that fall under both laws: erasure on request and seven-year unaltered retention directly oppose each other. Partitioning the ledger by regulatory scope removes the conflict for most records, and running incident response on the 72-hour clock satisfies both notification duties. Dual-regime records need a decision from qualified counsel. This is a compliance-engineering draft, not legal advice.",
  },
};

export const DEMO_SUMMARY: AnalysisSummary = {
  id: DEMO_ID,
  created_at: DEMO_ANALYSIS.created_at,
  feature_name: DEMO_ANALYSIS.feature_name,
  jurisdiction_a: DEMO_ANALYSIS.jurisdiction_a,
  jurisdiction_b: DEMO_ANALYSIS.jurisdiction_b,
  parent_id: null,
  amendment_title: null,
  stats: computeStats(DEMO_ANALYSIS.result),
  demo: true,
};
