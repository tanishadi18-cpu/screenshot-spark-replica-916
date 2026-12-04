import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { AnalysisRecord } from "@/lib/analysis-types";
import { exportAnalysisPdf } from "@/lib/export-pdf";

export function ExportButton({ record }: { record: AnalysisRecord }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="outline"
      className="bg-transparent"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await exportAnalysisPdf(record);
          toast.success("Report downloaded");
        } catch {
          toast.error("The report could not be created. Please try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? <Loader2 className="animate-spin" /> : <Download />} Export PDF
    </Button>
  );
}
