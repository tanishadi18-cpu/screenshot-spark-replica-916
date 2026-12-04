import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { FileText, FlaskConical, Loader2, Sparkles, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { AgentProgress } from "@/components/AgentProgress";
import { DemoBadge, Disclaimer, PageHeader, Panel, PanelTitle } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAnalysisRunner } from "@/hooks/use-analysis-runner";
import { LIMITS, analysisInputSchema } from "@/lib/analysis-types";
import { DEMO_INPUT } from "@/lib/demo-data";
import { EMPTY_DRAFT, readDraft, writeDraft, type Draft } from "@/lib/draft";
import { extractText } from "@/lib/extract-text";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/new-analysis")({
  head: () => pageHead("New Analysis", "Describe a product feature and supply the legal provisions of two jurisdictions to analyse."),
  component: NewAnalysisPage,
});

type FieldKey = Exclude<keyof Draft, "supporting_docs">;
const FIELD_ERRORS: Record<FieldKey, string> = {
  feature_name: "Enter the product or feature name.",
  feature_description: "Describe what the feature does.",
  jurisdiction_a: "Name Jurisdiction A.",
  jurisdiction_b: "Name Jurisdiction B.",
  provision_a: "Paste the legal provision for Jurisdiction A.",
  provision_b: "Paste the legal provision for Jurisdiction B.",
};

function NewAnalysisPage() {
  const navigate = useNavigate();
  const runner = useAnalysisRunner();
  const [form, setForm] = useState<Draft>(EMPTY_DRAFT);
  const [loaded, setLoaded] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [reading, setReading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  // The unsent form is kept for this browser tab, so it survives a visit to the library.
  useEffect(() => {
    setForm(readDraft());
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) writeDraft(form);
  }, [form, loaded]);

  const set = (key: FieldKey, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => {
      const { [key]: _removed, ...rest } = e;
      return rest;
    });
  };
  const isDemo = form.provision_a === DEMO_INPUT.provision_a && form.provision_b === DEMO_INPUT.provision_b;

  async function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setReading(true);
    try {
      for (const file of Array.from(files)) {
        if (form.supporting_docs.length >= LIMITS.docs) {
          toast.error(`You can attach up to ${LIMITS.docs} documents.`);
          break;
        }
        if (!/\.(pdf|txt)$/i.test(file.name)) {
          toast.error(`${file.name} is not a PDF or TXT file.`);
          continue;
        }
        if (file.size > 15 * 1024 * 1024) {
          toast.error(`${file.name} is larger than 15 MB.`);
          continue;
        }
        let text: string;
        try {
          text = await extractText(file);
        } catch {
          toast.error(`${file.name} could not be read.`);
          continue;
        }
        if (!text) {
          toast.error(`${file.name} contains no readable text. Scanned documents need text recognition first.`);
          continue;
        }
        if (text.length > LIMITS.docText) {
          toast.warning(`${file.name} is long: only its first ${LIMITS.docText.toLocaleString("en")} characters will be analysed.`);
          text = text.slice(0, LIMITS.docText);
        }
        const doc = { name: file.name.slice(0, 200), jurisdiction: "A" as const, text };
        setForm((f) => (f.supporting_docs.length >= LIMITS.docs ? f : { ...f, supporting_docs: [...f.supporting_docs, doc] }));
      }
    } finally {
      setReading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function analyse() {
    const parsed = analysisInputSchema.safeParse(form);
    if (!parsed.success) {
      const next: Partial<Record<FieldKey, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string" && key in FIELD_ERRORS) {
          const field = key as FieldKey;
          next[field] = form[field].trim() ? "This text is too long." : FIELD_ERRORS[field];
        }
      }
      setErrors(next);
      toast.error("Please complete the highlighted fields.");
      return;
    }
    const done = await runner.run(parsed.data);
    if (done) {
      writeDraft(EMPTY_DRAFT);
      navigate({ to: "/analysis/$id", params: { id: done.id } });
    }
  }

  async function saveAgain() {
    const done = await runner.retrySave();
    if (done) {
      writeDraft(EMPTY_DRAFT);
      navigate({ to: "/analysis/$id", params: { id: done.id } });
    }
  }

  const field = (key: FieldKey, label: string, node: React.ReactNode, hint?: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={key}>{label}</Label>
      {node}
      {errors[key] ? (
        <p id={`${key}-error`} role="alert" className="text-sm text-critical">{errors[key]}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
  const common = (key: FieldKey) => ({
    id: key,
    value: form[key],
    disabled: runner.running,
    "aria-invalid": errors[key] ? true : undefined,
    className: "bg-background/40",
  });

  return (
    <>
      <PageHeader
        eyebrow="New Analysis"
        title="Analyse a feature"
        description="The agents work only from the legal text you supply here. They do not look up or recall laws on their own."
        actions={
          <>
            <Button variant="outline" className="bg-transparent" disabled={runner.running} onClick={() => { setForm(DEMO_INPUT); setErrors({}); }}>
              <FlaskConical /> Load demo example
            </Button>
            <Button asChild variant="outline" className="bg-transparent">
              <Link to="/library">Browse library</Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <form
          className="space-y-6"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void analyse();
          }}
        >
          <Panel>
            <PanelTitle>Product feature</PanelTitle>
            {isDemo ? (
              <p className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <DemoBadge /> Sample inputs. Jurisdiction B is a fictional statute.
              </p>
            ) : null}
            <div className="space-y-4">
              {field("feature_name", "Product or feature name", <Input {...common("feature_name")} maxLength={LIMITS.name} onChange={(e) => set("feature_name", e.target.value)} placeholder="e.g. Unified Customer Ledger" />)}
              {field(
                "feature_description",
                "Product feature description",
                <Textarea {...common("feature_description")} rows={5} maxLength={LIMITS.description} onChange={(e) => set("feature_description", e.target.value)} placeholder="What the feature does, what data it stores and how long, and who can access it." />,
              )}
            </div>
          </Panel>

          <div className="grid gap-6 lg:grid-cols-2">
            {(["a", "b"] as const).map((side) => {
              const j = `jurisdiction_${side}` as const;
              const p = `provision_${side}` as const;
              const letter = side.toUpperCase();
              return (
                <Panel key={side}>
                  <PanelTitle>Jurisdiction {letter}</PanelTitle>
                  <div className="space-y-4">
                    {field(j, `Jurisdiction ${letter}`, <Input {...common(j)} maxLength={LIMITS.jurisdiction} onChange={(e) => set(j, e.target.value)} placeholder={side === "a" ? "e.g. European Union" : "e.g. India"} />)}
                    {field(
                      p,
                      `Legal provision from Jurisdiction ${letter}`,
                      <Textarea {...common(p)} rows={12} maxLength={LIMITS.provision} onChange={(e) => set(p, e.target.value)} className="bg-background/40 font-mono text-[13px] leading-relaxed" placeholder="Paste the exact statutory wording, including article or section numbers." />,
                      "Paste the wording exactly. Quotes that cannot be found in it are discarded.",
                    )}
                  </div>
                </Panel>
              );
            })}
          </div>

          <Panel>
            <PanelTitle hint={`Optional. PDF or TXT, up to ${LIMITS.docs} files. The text is read in your browser and added to the legal corpus.`}>
              Supporting legal documents
            </PanelTitle>
            <input
              ref={fileInput}
              id="supporting-docs"
              type="file"
              accept=".pdf,.txt,application/pdf,text/plain"
              multiple
              className="sr-only"
              onChange={(e) => void addFiles(e.target.files)}
            />
            <Button type="button" variant="outline" className="bg-transparent" disabled={runner.running || reading || form.supporting_docs.length >= LIMITS.docs} onClick={() => fileInput.current?.click()}>
              {reading ? <Loader2 className="animate-spin" /> : <Upload />} Upload PDF or TXT
            </Button>
            {form.supporting_docs.length ? (
              <ul className="mt-4 space-y-2">
                {form.supporting_docs.map((doc, i) => (
                  <li key={`${doc.name}-${i}`} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 rounded-xl border border-border bg-background/40 p-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <FileText className="size-4 shrink-0 text-primary-glow" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{doc.name}</p>
                        <p className="text-xs text-muted-foreground">{doc.text.length.toLocaleString("en")} characters</p>
                      </div>
                    </div>
                    <Select
                      value={doc.jurisdiction}
                      disabled={runner.running}
                      onValueChange={(v) =>
                        setForm((f) => ({
                          ...f,
                          supporting_docs: f.supporting_docs.map((d, n) => (n === i ? { ...d, jurisdiction: v === "B" ? "B" : "A" } : d)),
                        }))
                      }
                    >
                      <SelectTrigger aria-label={`Jurisdiction for ${doc.name}`} className="w-36 bg-background/40">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="A">Jurisdiction A</SelectItem>
                        <SelectItem value="B">Jurisdiction B</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${doc.name}`} disabled={runner.running} onClick={() => setForm((f) => ({ ...f, supporting_docs: f.supporting_docs.filter((_, n) => n !== i) }))}>
                      <Trash2 />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : null}
          </Panel>

          {runner.error ? (
            <div role="alert" className="rounded-xl border border-critical/40 bg-critical/10 p-4 text-sm text-critical">
              <p>{runner.error}</p>
              {runner.canRetrySave ? (
                <Button type="button" size="sm" className="mt-3" disabled={runner.running} onClick={() => void saveAgain()}>
                  Save result again
                </Button>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-4">
            <Button type="submit" size="lg" disabled={runner.running} className="bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-90">
              {runner.running ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {runner.running ? "Analysing…" : "Analyze Regulations"}
            </Button>
            <p className="text-sm text-muted-foreground">Usually takes one to two minutes. Keep this page open.</p>
          </div>
        </form>

        <aside className="space-y-6 xl:sticky xl:top-8 xl:self-start">
          <Panel>
            <PanelTitle hint="Each agent hands its work to the next.">Agent pipeline</PanelTitle>
            <AgentProgress states={runner.states} />
          </Panel>
          <Disclaimer />
        </aside>
      </div>
    </>
  );
}
