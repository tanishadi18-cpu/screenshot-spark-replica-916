import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";

import { DEMO_ID, type AnalysisRecord, type AnalysisSummary } from "./analysis-types";
import { getAnalysis, listAnalyses } from "./analyses.functions";
import { DEMO_ANALYSIS, DEMO_SUMMARY } from "./demo-data";

/** Saved analyses, newest first, followed by the built-in demo entry. */
export const analysesListQuery = queryOptions({
  queryKey: ["analyses"],
  queryFn: async (): Promise<AnalysisSummary[]> => [...(await listAnalyses()), DEMO_SUMMARY],
});

export function analysisQuery(id: string) {
  return queryOptions({
    queryKey: ["analysis", id],
    queryFn: async (): Promise<AnalysisRecord> => {
      if (id === DEMO_ID) return DEMO_ANALYSIS;
      if (!z.uuid().safeParse(id).success) throw notFound();
      const record = await getAnalysis({ data: { id } });
      if (!record) throw notFound();
      return record;
    },
  });
}
