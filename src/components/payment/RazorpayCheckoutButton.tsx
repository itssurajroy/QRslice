import { useState } from "react";
import { createClientOnlyFn } from "@tanstack/react-start";
import { Loader2, ShieldCheck, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import type {
  RazorpaySuccessResponse,
  RazorpayVerifyResponse,
  RazorpayCheckoutOptions,
} from "@/lib/razorpay.client";
import { toast } from "sonner";

const runRazorpayCheckout = createClientOnlyFn(async (opts: RazorpayCheckoutOptions) => {
  const { triggerRazorpayStandardCheckout } = await import("@/lib/razorpay.client");
  return await triggerRazorpayStandardCheckout(opts);
});

export interface RazorpayCheckoutButtonProps {
  amountPaise: number; // e.g. 10000 = ₹100
  currency?: string;
  name?: string;
  description?: string;
  customerName?: string;
  customerEmail?: string;
  customerContact?: string;
  themeColor?: string;
  className?: string;
  variant?: "default" | "outline" | "secondary";
  children?: React.ReactNode;
  disabled?: boolean;
  onSuccess?: (data: {
    payment: RazorpaySuccessResponse;
    verification: RazorpayVerifyResponse;
  }) => void;
  onError?: (err: Error) => void;
}

export function RazorpayCheckoutButton({
  amountPaise,
  currency = "INR",
  name = "QRslice",
  description = "Digital Purchase",
  customerName = "",
  customerEmail = "",
  customerContact = "",
  themeColor = "#7C3AED",
  className,
  variant = "default",
  children,
  disabled = false,
  onSuccess,
  onError,
}: RazorpayCheckoutButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleCheckout = async () => {
    if (amountPaise < 100) {
      toast.error("Minimum checkout amount is 100 paise (₹1.00).");
      return;
    }

    setLoading(true);
    try {
      const result = await runRazorpayCheckout({
        amount: amountPaise,
        currency,
        name,
        description,
        prefill: {
          name: customerName,
          email: customerEmail,
          contact: customerContact,
        },
        theme: {
          color: themeColor,
        },
      });

      toast.success(
        `Payment verified successfully! ID: ${result.payment.razorpay_payment_id.slice(-6)}`,
      );

      if (onSuccess) {
        onSuccess(result);
      }
    } catch (err: any) {
      const msg = err.message || "Payment process could not be completed.";
      if (msg.includes("cancelled")) {
        toast.info("Payment window was closed.");
      } else {
        toast.error(msg);
      }
      if (onError) {
        onError(err);
      }
    } finally {
      setLoading(false);
    }
  };

  const amountRupees = (amountPaise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  return (
    <Button
      type="button"
      onClick={handleCheckout}
      disabled={disabled || loading}
      variant={variant}
      className={
        className ||
        "h-12 w-full gap-2 rounded-2xl bg-primary font-bold text-primary-foreground shadow-md transition-all hover:opacity-95 active:scale-[0.99]"
      }
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Opening Gateway...</span>
        </>
      ) : children ? (
        children
      ) : (
        <>
          <CreditCard className="h-4 w-4" />
          <span>Pay ₹{amountRupees} with Razorpay</span>
        </>
      )}
    </Button>
  );
}
