import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setTestimonialApprovalAdminFn } from "@/lib/social.functions";

interface TestimonialApprovalButtonProps {
  id: string;
  approved: boolean;
  onUpdated?: (approved: boolean) => void;
}

export function TestimonialApprovalButton({
  id,
  approved,
  onUpdated,
}: TestimonialApprovalButtonProps) {
  const [busy, setBusy] = useState(false);
  const mutate = useServerFn(setTestimonialApprovalAdminFn);

  const handleToggle = async (next: boolean) => {
    setBusy(true);
    try {
      const res = await mutate({ data: { id, approved: next } });
      toast.success(res.approved ? "Testimonial approved." : "Testimonial rejected.");
      onUpdated?.(res.approved);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update testimonial.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      {!approved && (
        <Button
          type="button"
          size="sm"
          disabled={busy}
          onClick={() => handleToggle(true)}
          className="h-8 gap-1 text-xs font-semibold"
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          Approve
        </Button>
      )}
      {approved && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => handleToggle(false)}
          className="h-8 gap-1 text-xs font-semibold"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Reject
        </Button>
      )}
    </div>
  );
}
