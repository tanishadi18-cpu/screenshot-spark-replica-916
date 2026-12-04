import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { Database, Json } from "@/integrations/supabase/types";
import {
  amendmentSchema,
  analysisInputSchema,
  analysisResultSchema,
  overallAssessment,
  supportingDocSchema,
  type Amendment,
  type AnalysisInput,
  type AnalysisRecord,
  type AnalysisResult,
  type AnalysisSummary,
  type Stats,
} from "./analysis-types";
import { computeStats } from "./evidence";

/** Server client for the shared, public history. The table allows reading and adding only. */
function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    // Opaque sb_ keys are not JWTs: send only apikey, not the default Authorization bearer.
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

const count = z.number().int().min(0).catch(0);
const statsSchema = z.object({
  rows: count,
  direct: count,
  apparent: count,
  potential: count,
  none: count,
  critical: count,
  high: count,
  medium: count,
  low: count,
  overall: overallAssessment.catch("insufficient_evidence"),
});

function toJson(value: unknown): NonNullable<Json> {
  return JSON.parse(JSON.stringify(value)) as NonNullable<Json>;
}

export async function fetchAnalysisList(): Promise<AnalysisSummary[]> {
  const { data, error } = await publicClient()
    .from("analyses")
    .select("id, created_at, feature_name, jurisdiction_a, jurisdiction_b, parent_id, stats, amendment")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) {
    console.error("[analyses] list failed", error.message);
    throw new Error("The analysis history could not be loaded.");
  }
  return data.map((row) => {
    const amendment = amendmentSchema.safeParse(row.amendment);
    const stats: Stats = statsSchema.parse(row.stats ?? {});
    return {
      id: row.id,
      created_at: row.created_at,
      feature_name: row.feature_name,
      jurisdiction_a: row.jurisdiction_a,
      jurisdiction_b: row.jurisdiction_b,
      parent_id: row.parent_id,
      amendment_title: amendment.success ? amendment.data.title : null,
      stats,
      demo: false,
    };
  });
}

export async function fetchAnalysis(id: string): Promise<AnalysisRecord | null> {
  const { data, error } = await publicClient().from("analyses").select("*").eq("id", id).maybeSingle();
  if (error) {
    console.error("[analyses] read failed", error.message);
    throw new Error("The analysis could not be loaded.");
  }
  if (!data) return null;
  const result = analysisResultSchema.safeParse(data.result);
  if (!result.success) return null;
  const docs = z.array(supportingDocSchema).safeParse(data.supporting_docs);
  const amendment = amendmentSchema.safeParse(data.amendment);
  return {
    id: data.id,
    created_at: data.created_at,
    feature_name: data.feature_name,
    feature_description: data.feature_description,
    jurisdiction_a: data.jurisdiction_a,
    jurisdiction_b: data.jurisdiction_b,
    provision_a: data.provision_a,
    provision_b: data.provision_b,
    supporting_docs: docs.success ? docs.data : [],
    parent_id: data.parent_id,
    amendment: amendment.success ? amendment.data : null,
    result: result.data,
    demo: false,
  };
}

export async function insertAnalysis(
  input: AnalysisInput,
  result: AnalysisResult,
  amendment: Amendment | null,
): Promise<string> {
  const clean = analysisInputSchema.parse(input);
  const parentId = amendment && z.uuid().safeParse(amendment.base_id).success ? amendment.base_id : null;
  const { data, error } = await publicClient()
    .from("analyses")
    .insert({
      feature_name: clean.feature_name,
      feature_description: clean.feature_description,
      jurisdiction_a: clean.jurisdiction_a,
      jurisdiction_b: clean.jurisdiction_b,
      provision_a: clean.provision_a,
      provision_b: clean.provision_b,
      supporting_docs: toJson(clean.supporting_docs),
      result: toJson(result),
      stats: toJson(computeStats(result)),
      parent_id: parentId,
      amendment: amendment ? toJson(amendment) : null,
    })
    .select("id")
    .single();
  if (error) {
    console.error("[analyses] save failed", error.message);
    throw new Error("The analysis could not be saved.");
  }
  return data.id;
}
