import type { AnalysisRecord } from "./analysis-types";
import { CONFLICT_LABEL, EVIDENCE_LABEL, OVERALL_LABEL, SEVERITY_LABEL, formatDate } from "./format";

/** The built-in PDF fonts cover Latin-1 only: map common typographic characters and drop the rest. */
function latin(text: string): string {
  return text
    .replace(/[\u2018\u2019\u2032]/g, "'")
    .replace(/[\u201C\u201D\u2033]/g, '"')
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\u00A1-\u00FF]/g, "?");
}

/** Builds the report in the browser and downloads it. Called from a click handler only. */
export async function exportAnalysisPdf(record: AnalysisRecord): Promise<void> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const margin = 40;
  const width = doc.internal.pageSize.getWidth() - margin * 2;
  const pageHeight = doc.internal.pageSize.getHeight();
  const { result } = record;
  let y = margin;

  const ensure = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };
  const para = (text: string, size = 10, style: "normal" | "bold" | "italic" = "normal", color: [number, number, number] = [40, 48, 66]) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(latin(text), width) as string[];
    for (const line of lines) {
      ensure(size * 1.4);
      doc.text(line, margin, y + size);
      y += size * 1.4;
    }
    y += 4;
  };
  const heading = (text: string) => {
    y += 8;
    ensure(40);
    para(text, 13, "bold", [13, 23, 48]);
  };

  doc.setFillColor(13, 23, 48);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 86, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text("LexForge AI", margin, 38);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(150, 200, 255);
  doc.text("Cross-jurisdictional regulatory conflict report", margin, 56);
  doc.text(latin(formatDate(record.created_at)), margin, 72);
  y = 104;

  if (record.demo) para("DEMO DATA: this report was generated from built-in sample data, not from a real analysis.", 10, "bold", [176, 80, 0]);
  para(
    "Compliance-engineering draft, not formal legal advice. Every claim below is traced to the legal text supplied to the analysis. Have qualified counsel review it before relying on it.",
    9,
    "italic",
    [90, 98, 116],
  );

  heading(record.feature_name);
  para(record.feature_description);
  para(`Jurisdiction A: ${record.jurisdiction_a}`, 10, "bold");
  para(`Jurisdiction B: ${record.jurisdiction_b}`, 10, "bold");
  if (record.amendment) para(`Simulated amendment (Jurisdiction ${record.amendment.target}): ${record.amendment.title}`, 10, "bold");

  heading("Overall compliance assessment");
  para(OVERALL_LABEL[result.overall], 11, "bold");
  para(result.overall_summary);

  heading("Conflict matrix");
  if (result.rows.length === 0) {
    para("No conflict matrix was produced: the supplied legal text did not contain enough verifiable evidence.");
  } else {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [["Requirement", "Jurisdiction A", "Jurisdiction B", "Conflict", "Severity", "Evidence"]],
      body: result.rows.map((r) => [
        latin(`${r.id}  ${r.requirement}`),
        latin(r.position_a),
        latin(r.position_b),
        CONFLICT_LABEL[r.conflict],
        SEVERITY_LABEL[r.severity],
        EVIDENCE_LABEL[r.evidence],
      ]),
      styles: { fontSize: 8, cellPadding: 5, valign: "top", textColor: [40, 48, 66] },
      headStyles: { fillColor: [13, 23, 48], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [244, 247, 252] },
      columnStyles: { 0: { cellWidth: 95 }, 3: { cellWidth: 62 }, 4: { cellWidth: 48 }, 5: { cellWidth: 62 } },
    });
    const last = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable;
    y = (last?.finalY ?? y) + 12;

    heading("Row details and recommendations");
    for (const r of result.rows) {
      ensure(60);
      para(`${r.id}  ${r.requirement}  [${CONFLICT_LABEL[r.conflict]}, ${SEVERITY_LABEL[r.severity]}]`, 11, "bold", [13, 23, 48]);
      para(`Explanation: ${r.explanation}`);
      para(`Evidence status: ${EVIDENCE_LABEL[r.evidence]}. ${r.evidence_note}`);
      for (const id of r.obligation_ids) {
        const o = result.obligations.find((x) => x.id === id);
        if (o) para(`${o.id}, ${o.citation}: "${o.quote}"`, 9, "italic", [70, 80, 100]);
      }
      if (r.solution) {
        para(`Recommended solution: ${r.solution.summary}`);
        r.solution.implementation_steps.forEach((s, i) => para(`   ${i + 1}. ${s}`, 9));
        para(`Rights preserved: ${r.solution.rights_preserved}`, 9);
      } else if (r.solution_withheld_reason) {
        para(`Recommendation withheld: ${r.solution_withheld_reason}`, 10, "bold", [176, 40, 40]);
      } else if (r.conflict !== "none") {
        para("No workaround was proposed. Refer this row to qualified counsel.");
      }
      y += 6;
    }
  }

  const list = (title: string, items: string[]) => {
    if (items.length === 0) return;
    heading(title);
    items.forEach((item) => para(`-  ${item}`));
  };
  list(
    "Mandatory obligations not covered by the matrix",
    result.unaddressed_mandatory.map((id) => {
      const o = result.obligations.find((x) => x.id === id);
      return o ? `${o.id}, ${o.citation}: "${o.quote}"` : id;
    }),
  );
  list("Unresolved legal questions", result.unresolved_questions);
  list("Evidence the supplied text does not contain", result.evidence_gaps);
  list(
    "Claims withheld (quote not found in the supplied text)",
    result.obligations.filter((o) => !o.verified).map((o) => `${o.citation}: "${o.quote}"`),
  );

  heading("Evidence and citation references");
  for (const o of result.obligations.filter((x) => x.verified)) {
    const source = result.sources.find((s) => s.id === o.source_id)?.label ?? "Supplied text";
    para(`${o.id}, ${o.citation} (${source})`, 9, "bold");
    para(`"${o.quote}"`, 9, "italic", [70, 80, 100]);
  }

  const slug = record.feature_name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "analysis";
  doc.save(`lexforge-${slug}.pdf`);
}
