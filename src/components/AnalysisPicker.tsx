import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { AnalysisSummary } from "@/lib/analysis-types";
import { formatDate } from "@/lib/format";

type Props = { analyses: AnalysisSummary[]; value: string; onChange: (id: string) => void; label: string };

export function AnalysisPicker({ analyses, value, onChange, label }: Props) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="h-11 w-full bg-background/40 sm:max-w-xl">
        <SelectValue placeholder="Choose an analysis" />
      </SelectTrigger>
      <SelectContent>
        {analyses.map((a) => (
          <SelectItem key={a.id} value={a.id}>
            {a.demo ? "Demo data: " : ""}
            {a.feature_name}
            {a.amendment_title ? ` (amendment: ${a.amendment_title})` : ""} · {formatDate(a.created_at)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
