import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useMemo, useState } from "react";

import { INITIAL_AGENT_STATES } from "@/components/AgentProgress";
import { conflictStep, mappingStep, researchStep, solutionStep, validationStep } from "@/lib/agents.functions";
import { saveAnalysis } from "@/lib/analyses.functions";
import type { Amendment, AnalysisInput, AnalysisResult } from "@/lib/analysis-types";
import { PipelineError, runPipeline, type AgentKey, type AgentState, type PipelineApi } from "@/lib/pipeline";

type Finished = { id: string; input: AnalysisInput; result: AnalysisResult; amendment: Amendment | null };
type Unsaved = Omit<Finished, "id">;

/** Runs the five agents, saves the result to the shared history and reports progress. */
export function useAnalysisRunner() {
  const queryClient = useQueryClient();
  const research = useServerFn(researchStep);
  const mapping = useServerFn(mappingStep);
  const conflict = useServerFn(conflictStep);
  const solution = useServerFn(solutionStep);
  const validation = useServerFn(validationStep);
  const save = useServerFn(saveAnalysis);
  const api: PipelineApi = useMemo(
    () => ({ research, mapping, conflict, solution, validation }),
    [research, mapping, conflict, solution, validation],
  );

  const [states, setStates] = useState<Record<AgentKey, AgentState>>(INITIAL_AGENT_STATES);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A finished analysis whose save failed: kept so the AI work is not repeated.
  const [unsaved, setUnsaved] = useState<Unsaved | null>(null);

  const persist = useCallback(
    async (item: Unsaved): Promise<Finished | null> => {
      try {
        const { id } = await save({ data: item });
        setUnsaved(null);
        await queryClient.invalidateQueries({ queryKey: ["analyses"] });
        return { id, ...item };
      } catch {
        setUnsaved(item);
        setError("The analysis finished but could not be saved. Your result is kept on this page; try saving again.");
        return null;
      }
    },
    [save, queryClient],
  );

  const run = useCallback(
    async (
      input: AnalysisInput,
      amendment: Amendment | null = null,
      previousRows: { id: string; requirement: string }[] = [],
    ): Promise<Finished | null> => {
      setRunning(true);
      setError(null);
      setUnsaved(null);
      setStates(INITIAL_AGENT_STATES);
      try {
        const result = await runPipeline(input, api, (agent, state) => setStates((s) => ({ ...s, [agent]: state })), previousRows);
        return await persist({ input, result, amendment });
      } catch (e) {
        setError(e instanceof PipelineError ? e.message : "The analysis could not be completed. Your inputs are kept; please try again.");
        return null;
      } finally {
        setRunning(false);
      }
    },
    [api, persist],
  );

  const retrySave = useCallback(async () => {
    if (!unsaved) return null;
    setRunning(true);
    setError(null);
    try {
      return await persist(unsaved);
    } finally {
      setRunning(false);
    }
  }, [unsaved, persist]);

  return { states, running, error, run, retrySave, canRetrySave: unsaved !== null };
}
