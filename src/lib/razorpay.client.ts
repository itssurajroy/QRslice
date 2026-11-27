/**
 * Razorpay Standard Web Checkout Client Integration
 * Loads https://checkout.razorpay.com/v1/checkout.js and manages modal presentation
 */

declare global {
  interface Window {
    Razorpay?: any;
  }
}

export interface RazorpayPrefill {
  name?: string;
  email?: string;
  contact?: string;
}

export interface RazorpayCheckoutOptions {
  key?: string;
  amount: number; // in paise (e.g. 10000 = ₹100.00)
  currency?: string; // e.g. "INR"
  name?: string;
  description?: string;
  image?: string;
  order_id?: string;
  receipt?: string;
  prefill?: RazorpayPrefill;
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  onSuccess?: (response: RazorpaySuccessResponse) => void;
  onError?: (error: any) => void;
  onDismiss?: () => void;
}

export interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export interface RazorpayVerifyResponse {
  success: boolean;
  message?: string;
  order_id?: string;
  payment_id?: string;
  error?: string;
}

/**
 * Loads the Razorpay standard checkout.js script asynchronously
 */
export function loadRazorpayCheckoutScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }

    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(true));
      existingScript.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      console.error("Failed to load Razorpay checkout script.");
      resolve(false);
    };

    document.body.appendChild(script);
  });
}

/**
 * Calls backend POST /api/create-order
 */
export async function createOrderApi(params: {
  amount: number; // in paise
  currency?: string;
  receipt?: string;
  notes?: Record<string, string>;
}): Promise<{ order_id: string; amount: number; currency: string }> {
  const res = await fetch("/api/create-order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `Order creation failed with status ${res.status}`);
  }

  return data;
}

/**
 * Calls backend POST /api/verify-payment
 */
export async function verifyPaymentApi(params: {
  order_id: string;
  payment_id: string;
  signature: string;
}): Promise<RazorpayVerifyResponse> {
  const res = await fetch("/api/verify-payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      order_id: params.order_id,
      payment_id: params.payment_id,
      signature: params.signature,
      // Pass standard razorpay prefix variants as well
      razorpay_order_id: params.order_id,
      razorpay_payment_id: params.payment_id,
      razorpay_signature: params.signature,
    }),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || "Payment signature verification failed");
  }

  return data;
}

/**
 * High-level helper: Creates order, opens Razorpay modal, and verifies payment signature on completion.
 */
export async function triggerRazorpayStandardCheckout(
  options: RazorpayCheckoutOptions,
): Promise<{
  payment: RazorpaySuccessResponse;
  verification: RazorpayVerifyResponse;
}> {
  const scriptLoaded = await loadRazorpayCheckoutScript();
  if (!scriptLoaded || !window.Razorpay) {
    throw new Error("Unable to initialize Razorpay checkout. Please check your internet connection.");
  }

  // 1. Create order if not already provided
  let orderId = options.order_id;
  let orderAmount = options.amount;
  let orderCurrency = options.currency || "INR";

  if (!orderId) {
    const createdOrder = await createOrderApi({
      amount: options.amount,
      currency: orderCurrency,
      receipt: options.receipt,
      notes: options.notes,
    });
    orderId = createdOrder.order_id;
    orderAmount = createdOrder.amount;
    orderCurrency = createdOrder.currency;
  }

  const razorpayKey =
    options.key ||
    import.meta.env.VITE_RAZORPAY_KEY_ID ||
    "";

  if (!razorpayKey) {
    throw new Error("Razorpay Key ID is not configured (VITE_RAZORPAY_KEY_ID).");
  }

  return new Promise((resolve, reject) => {
    let resolved = false;

    const rzpOptions = {
      key: razorpayKey,
      amount: orderAmount,
      currency: orderCurrency,
      name: options.name || "QRslice",
      description: options.description || "Digital Purchase",
      image: options.image || "/logo-icon.png",
      order_id: orderId,
      prefill: options.prefill || {},
      theme: {
        color: options.theme?.color || "#7C3AED",
      },
      handler: async (response: RazorpaySuccessResponse) => {
        resolved = true;
        try {
          // STEP 3: Verify Signature via backend endpoint
          const verification = await verifyPaymentApi({
            order_id: response.razorpay_order_id || orderId!,
            payment_id: response.razorpay_payment_id,
            signature: response.razorpay_signature,
          });

          if (options.onSuccess) {
            options.onSuccess(response);
          }

          resolve({
            payment: response,
            verification,
          });
        } catch (verifyErr) {
          if (options.onError) {
            options.onError(verifyErr);
          }
          reject(verifyErr);
        }
      },
      modal: {
        ondismiss: () => {
          if (!resolved) {
            if (options.onDismiss) {
              options.onDismiss();
            }
            reject(new Error("Payment was cancelled by the user."));
          }
        },
      },
    };

    const rzpInstance = new window.Razorpay(rzpOptions);

    rzpInstance.on("payment.failed", (response: any) => {
      resolved = true;
      const errorMsg =
        response.error?.description ||
        response.error?.reason ||
        "Payment transaction failed.";
      if (options.onError) {
        options.onError(new Error(errorMsg));
      }
      reject(new Error(errorMsg));
    });

    rzpInstance.open();
  });
}
