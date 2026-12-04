import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";

import { DemoBadge, PageHeader, Panel } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { readDraft, writeDraft } from "@/lib/draft";
import { pageHead } from "@/lib/head";
import { LIBRARY, type LibraryEntry } from "@/lib/library-data";

export const Route = createFileRoute("/library")({
  head: () => pageHead("Regulatory Library", "Sample statutory provisions you can load into a new analysis."),
  validateSearch: (s: Record<string, unknown>): { q?: string } => {
    const q = s["q"];
    return typeof q === "string" && q.trim() ? { q: q.slice(0, 80) } : {};
  },
  component: LibraryPage,
});

function LibraryPage() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const go = useNavigate();
  const needle = (q ?? "").trim().toLowerCase();
  const entries = LIBRARY.filter(
    (e) => !needle || `${e.jurisdiction} ${e.instrument} ${e.citation} ${e.topic} ${e.text}`.toLowerCase().includes(needle),
  );

  function use(entry: LibraryEntry, side: "a" | "b") {
    const draft = readDraft();
    const provisionKey = `provision_${side}` as const;
    const jurisdictionKey = `jurisdiction_${side}` as const;
    const sameRegime = draft[jurisdictionKey] === entry.jurisdiction && draft[provisionKey].trim() !== "";
    writeDraft({
      ...draft,
      [jurisdictionKey]: entry.jurisdiction,
      // Adding a second provision from the same law appends it instead of replacing the first.
      [provisionKey]: sameRegime && !draft[provisionKey].includes(entry.text) ? `${draft[provisionKey].trim()}\n\n${entry.text}` : sameRegime ? draft[provisionKey] : entry.text,
    });
    go({ to: "/new-analysis" });
  }

  return (
    <>
      <PageHeader
        eyebrow="Regulatory Library"
        title="Sample provisions"
        description="Load a provision into a new analysis as Jurisdiction A or B. For real work, paste the official wording of the laws you need on the New Analysis page."
      />
      <Panel className="mb-6">
        <p className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <DemoBadge /> Everything in this library is sample content. The European Union entries are shortened excerpts to check against the official text; the Republic of Meridia statute is fictional.
        </p>
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search provisions"
            placeholder="Search by topic, citation or wording"
            defaultValue={q ?? ""}
            onChange={(e) => {
              const value = e.target.value;
              navigate({ search: value.trim() ? { q: value } : {}, replace: true });
            }}
            className="bg-background/40 pl-9"
          />
        </div>
      </Panel>

      {entries.length ? (
        <ul className="grid gap-4 lg:grid-cols-2">
          {entries.map((e) => (
            <li key={e.id}>
              <Panel className="flex h-full flex-col">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-border bg-background/50 px-2.5 py-0.5 text-xs">{e.topic}</span>
                  <DemoBadge />
                  {e.fictional ? <span className="rounded-full border border-high/40 bg-high/10 px-2.5 py-0.5 text-xs text-high">Fictional statute</span> : null}
                </div>
                <h2 className="mt-3 text-lg font-semibold">{e.citation}</h2>
                <p className="text-sm text-muted-foreground">
                  {e.instrument} · {e.jurisdiction}
                </p>
                <p className="mt-3 flex-1 rounded-xl border border-border bg-background/50 p-3 font-mono text-[13px] leading-relaxed">{e.text}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => use(e, "a")} aria-label={`Use ${e.citation} as Jurisdiction A`}>Use as Jurisdiction A</Button>
                  <Button size="sm" variant="outline" className="bg-transparent" onClick={() => use(e, "b")} aria-label={`Use ${e.citation} as Jurisdiction B`}>
                    Use as Jurisdiction B
                  </Button>
                </div>
              </Panel>
            </li>
          ))}
        </ul>
      ) : (
        <Panel>
          <p className="text-muted-foreground">No provision matches “{q}”.</p>
        </Panel>
      )}
    </>
  );
}
