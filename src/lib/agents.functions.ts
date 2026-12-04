import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import {
  analysisInputSchema,
  buildSources,
  mappingSchema,
  obligationSchema,
  rawRowSchema,
  solutionSchema,
} from "./analysis-types";
import { runConflict, runMapping, runResearch, runSolution, runValidation } from "./agents.server";
import { verifyObligations } from "./evidence";

// These endpoints are open to everyone, so every input is size-capped before it reaches the model.
const MAX_STEP_PAYLOAD = 150_000;

function bounded<S extends z.ZodType>(schema: S) {
  return (data: unknown): z.infer<S> => {
    if (JSON.stringify(data ?? null).length > MAX_STEP_PAYLOAD + 80_000) {
      throw new Error("The request is too large.");
    }
    return schema.parse(data);
  };
}

const featureSchema = z.object({
  name: z.string().max(200),
  description: z.string().max(6000),
  jurisdiction_a: z.string().max(200),
  jurisdiction_b: z.string().max(200),
});
const obligations = z.array(obligationSchema).max(40);
const rows = z.array(rawRowSchema).max(30);

export const researchStep = createServerFn({ method: "POST" })
  .inputValidator(bounded(z.object({ input: analysisInputSchema })))
  .handler(async ({ data }) => {
    const sources = buildSources(data.input);
    const result = await runResearch(sources);
    if (!result.ok) return result;
    return {
      ok: true as const,
      data: {
        // Quotes are checked against the supplied text here, on the server.
        obligations: verifyObligations(result.data.obligations.slice(0, 40), sources),
        evidence_gaps: result.data.evidence_gaps.slice(0, 20),
      },
    };
  });

export const mappingStep = createServerFn({ method: "POST" })
  .inputValidator(bounded(z.object({ feature: featureSchema, obligations })))
  .handler(async ({ data }) => {
    const result = await runMapping(data.feature, data.obligations);
    if (!result.ok) return result;
    return { ok: true as const, data: { mappings: result.data.mappings.slice(0, 30) } };
  });

export const conflictStep = createServerFn({ method: "POST" })
  .inputValidator(
    bounded(
      z.object({
        feature: featureSchema,
        obligations,
        mappings: z.array(mappingSchema).max(30),
        previous_rows: z.array(z.object({ id: z.string().max(20), requirement: z.string().max(400) })).max(30),
      }),
    ),
  )
  .handler(async ({ data }) => {
    const result = await runConflict(data.feature, data.obligations, data.mappings, data.previous_rows);
    if (!result.ok) return result;
    return { ok: true as const, data: { rows: result.data.rows.slice(0, 30) } };
  });

export const solutionStep = createServerFn({ method: "POST" })
  .inputValidator(bounded(z.object({ feature: featureSchema, obligations, rows })))
  .handler(async ({ data }) => {
    const result = await runSolution(data.feature, data.obligations, data.rows);
    if (!result.ok) return result;
    return { ok: true as const, data: { solutions: result.data.solutions.slice(0, 30) } };
  });

export const validationStep = createServerFn({ method: "POST" })
  .inputValidator(
    bounded(
      z.object({
        input: analysisInputSchema,
        obligations,
        rows,
        solutions: z.array(solutionSchema).max(30),
      }),
    ),
  )
  .handler(async ({ data }) => {
    const { input } = data;
    return runValidation(
      {
        name: input.feature_name,
        description: input.feature_description,
        jurisdiction_a: input.jurisdiction_a,
        jurisdiction_b: input.jurisdiction_b,
      },
      buildSources(input),
      data.obligations,
      data.rows,
      data.solutions,
    );
  });
