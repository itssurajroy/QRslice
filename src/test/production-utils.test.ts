import { describe, expect, it, vi } from "vitest";
import { debounce } from "@/lib/debounce";
import { redactFields } from "@/lib/structured-log";
import { fetchWithTimeout } from "@/lib/safe-fetch";

describe("Production readiness helpers", () => {
  it("debounces rapid calls to the latest invocation", () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const debounced = debounce(fn, 150);
    debounced();
    debounced();
    debounced();
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(150);
    expect(fn).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it("redacts sensitive keys in structured logs", () => {
    const out = redactFields({
      event: "test",
      apiKey: "secret-123",
      authorization: "Bearer xyz",
      status: 200,
    });
    expect(out["apiKey"]).toBe("[REDACTED]");
    expect(out["authorization"]).toBe("[REDACTED]");
    expect(out["status"]).toBe(200);
  });

  it("returns response cleanly from fetchWithTimeout", async () => {
    const mockFetch = vi.fn().mockResolvedValue(new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", mockFetch);
    const res = await fetchWithTimeout("https://example.com", { timeoutMs: 2000 });
    expect(res.status).toBe(200);
    vi.unstubAllGlobals();
  });
});
