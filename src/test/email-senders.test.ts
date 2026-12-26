import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  sendWelcomeEmail,
  sendBillingReceiptEmail,
  sendSupportAckEmail,
} from "@/lib/email-senders.server";

describe("email-senders.server", () => {
  const originalKey = process.env.RESEND_API_KEY;

  beforeEach(() => {
    delete process.env.RESEND_API_KEY;
  });

  afterEach(() => {
    if (originalKey !== undefined) {
      process.env.RESEND_API_KEY = originalKey;
    } else {
      delete process.env.RESEND_API_KEY;
    }
    vi.restoreAllMocks();
  });

  it("skips gracefully when RESEND_API_KEY is unset (fail-soft)", async () => {
    expect(await sendWelcomeEmail("user@example.com", "demo")).toEqual({
      sent: false,
      skipped: true,
    });
    expect(await sendBillingReceiptEmail("user@example.com", "Pro", 149)).toEqual({
      sent: false,
      skipped: true,
    });
    expect(await sendSupportAckEmail("user@example.com", "Help")).toEqual({
      sent: false,
      skipped: true,
    });
  });

  it("calls Resend API once with icon.png logo and plain-text fallback when key is set", async () => {
    process.env.RESEND_API_KEY = "re_test_dummy_key";
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      status: 200,
    } as Response);

    const res = await sendBillingReceiptEmail("user@example.com", "Pro", 149);
    expect(res).toEqual({ sent: true });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [, init] = fetchSpy.mock.calls[0]!;
    const body = JSON.parse(String(init?.body));
    expect(body.html).toContain("https://www.qrslice.com/icon.png");
    expect(body.text).toContain("INR 149");
    expect(body.from).toContain("support@qrslice.com");
  });
});
