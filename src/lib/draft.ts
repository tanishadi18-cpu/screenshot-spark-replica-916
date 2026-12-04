import type { SupportingDoc } from "./analysis-types";

export type Draft = {
  feature_name: string;
  feature_description: string;
  jurisdiction_a: string;
  jurisdiction_b: string;
  provision_a: string;
  provision_b: string;
  supporting_docs: SupportingDoc[];
};

export const EMPTY_DRAFT: Draft = {
  feature_name: "",
  feature_description: "",
  jurisdiction_a: "",
  jurisdiction_b: "",
  provision_a: "",
  provision_b: "",
  supporting_docs: [],
};

const KEY = "lexforge-draft";

/** The unsent New Analysis form, kept for this browser tab. Call from effects and handlers only. */
export function readDraft(): Draft {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return EMPTY_DRAFT;
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? { ...EMPTY_DRAFT, ...(parsed as Partial<Draft>) } : EMPTY_DRAFT;
  } catch {
    return EMPTY_DRAFT;
  }
}

export function writeDraft(draft: Draft): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // Storage full or unavailable: the form still works, it just is not kept.
  }
}
