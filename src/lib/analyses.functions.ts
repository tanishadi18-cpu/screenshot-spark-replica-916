import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { amendmentSchema, analysisInputSchema, analysisResultSchema } from "./analysis-types";
import { fetchAnalysis, fetchAnalysisList, insertAnalysis } from "./analyses.server";

export const listAnalyses = createServerFn({ method: "GET" }).handler(async () => fetchAnalysisList());

export const getAnalysis = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.uuid() }).parse(d))
  .handler(async ({ data }) => fetchAnalysis(data.id));

export const saveAnalysis = createServerFn({ method: "POST" })
  .inputValidator((d) => {
    if (JSON.stringify(d ?? null).length > 700_000) throw new Error("The analysis is too large to save.");
    return z
      .object({
        input: analysisInputSchema,
        result: analysisResultSchema,
        amendment: amendmentSchema.nullable(),
      })
      .parse(d);
  })
  .handler(async ({ data }) => ({ id: await insertAnalysis(data.input, data.result, data.amendment) }));
