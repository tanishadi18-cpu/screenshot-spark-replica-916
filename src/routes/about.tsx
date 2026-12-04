import { Link, createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";

import { Disclaimer, PageHeader, Panel, PanelTitle } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/head";
import { AGENTS } from "@/lib/pipeline";

export const Route = createFileRoute("/about")({
  head: () => pageHead("About Project", "How LexForge AI finds cross-jurisdictional regulatory conflicts and keeps every claim traceable."),
  component: AboutPage,
});

const SAFEGUARDS = [
  "Every legal claim must point to wording in the text you supplied. Each quote is checked against that text by the app itself, outside the AI, and discarded if it is not found word for word.",
  "Citations are never invented. If the supplied text shows no article or section number, the report says so.",
  "Where the supplied text is silent, the report states that the evidence is insufficient instead of filling the gap.",
  "A direct conflict that the supplied text does not back is downgraded to a potential conflict.",
  "Mandatory duties found in the text but left out of the matrix are listed separately, never dropped.",
  "A workaround that would bypass, delay or narrow a mandatory right, an erasure right or a breach-notification deadline is withheld, and the reason is shown.",
  "All output is labelled a compliance-engineering draft, not formal legal advice.",
];

function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="About Project"
        title="LexForge AI"
        description="A cross-jurisdictional regulatory conflict resolver for teams that ship one product into many legal regimes."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <PanelTitle>The problem</PanelTitle>
          <p className="leading-relaxed text-muted-foreground">
            Global products face overlapping and sometimes contradictory laws. One regime may require data to be erased on request while another requires the same record to be kept for years. Finding these collisions by hand is slow, and they are usually found late.
          </p>
          <h3 className="mt-5 font-semibold">What LexForge AI does</h3>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">
            {[
              "Maps a proposed product feature against two regulatory frameworks.",
              "Produces a formal conflict matrix and explains why two clauses conflict.",
              "Separates direct conflicts from apparent and potential ones.",
              "Proposes engineering workarounds that keep both regimes' duties intact.",
              "Re-evaluates an earlier analysis when a simulated amendment is introduced, with a before-and-after comparison.",
              "Exports the report as a PDF.",
            ].map((t) => (
              <li key={t} className="flex gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-primary-glow" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel>
          <PanelTitle hint="Each agent has one job and passes its output to the next.">The five agents</PanelTitle>
          <ol className="space-y-3">
            {AGENTS.map((agent, i) => (
              <li key={agent.key} className="flex gap-3 rounded-xl border border-border bg-background/40 p-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-primary/40 font-mono text-xs text-primary-glow">{i + 1}</span>
                <div>
                  <p className="text-sm font-medium">{agent.name}</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">{agent.task}</p>
                </div>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel className="lg:col-span-2">
          <PanelTitle>Legal safety rules</PanelTitle>
          <ul className="grid gap-3 text-sm leading-relaxed text-muted-foreground lg:grid-cols-2">
            {SAFEGUARDS.map((t) => (
              <li key={t} className="flex gap-2 rounded-xl border border-border bg-background/40 p-3">
                <Check className="mt-0.5 size-4 shrink-0 text-success" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="lg:col-span-2">
          <PanelTitle>Limits to know about</PanelTitle>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            <li>The agents see only the text you supply. A law you did not paste or upload is not considered.</li>
            <li>Checking that a quote exists in the text does not prove the AI interpreted it correctly. Treat the reasoning as a draft for counsel to review.</li>
            <li>The history is shared: anyone with the link to this app can see every saved analysis. Do not enter confidential material.</li>
            <li>Scanned PDFs without a text layer cannot be read.</li>
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild className="bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-90">
              <Link to="/new-analysis">Start an analysis</Link>
            </Button>
            <Button asChild variant="outline" className="bg-transparent">
              <Link to="/analysis/$id" params={{ id: "demo" }}>See the demo report</Link>
            </Button>
          </div>
        </Panel>
      </div>
      <Disclaimer className="mt-6" />
    </>
  );
}
