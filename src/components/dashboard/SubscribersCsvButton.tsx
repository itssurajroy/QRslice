import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getMySubscribersCsvFn } from "@/lib/social.functions";

export function SubscribersCsvButton() {
  const [busy, setBusy] = useState(false);
  const fetchCsv = useServerFn(getMySubscribersCsvFn);

  const handleDownload = async () => {
    setBusy(true);
    try {
      const res = await fetchCsv();
      if (res.count === 0) {
        toast.info("No subscribers yet to export.");
        return;
      }
      const blob = new Blob([res.csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "qrslice-subscribers.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${res.count} subscriber(s).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not export subscribers CSV.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={busy}
      onClick={handleDownload}
      className="min-h-[40px] gap-2 text-xs font-bold"
    >
      <Download className="h-3.5 w-3.5" aria-hidden="true" />
      {busy ? "Exporting..." : "Export Subscribers CSV"}
    </Button>
  );
}
