import { describe, expect, it } from "vitest";
import { CircuitBreaker } from "@/lib/circuit-breaker";

describe("CircuitBreaker", () => {
  it("opens after reaching threshold, transitions to half-open, and closes on success", async () => {
    let time = 1000;
    const breaker = new CircuitBreaker(2, 5000, () => time);

    await expect(breaker.execute(() => Promise.reject(new Error("fail 1")))).rejects.toThrow();
    expect(breaker.getState()).toBe("closed");

    await expect(breaker.execute(() => Promise.reject(new Error("fail 2")))).rejects.toThrow();
    expect(breaker.getState()).toBe("open");

    const fb = await breaker.execute(
      () => Promise.resolve("live"),
      () => "fallback",
    );
    expect(fb).toBe("fallback");

    time += 5000;
    expect(breaker.getState()).toBe("half-open");

    const ok = await breaker.execute(() => Promise.resolve("recovered"));
    expect(ok).toBe("recovered");
    expect(breaker.getState()).toBe("closed");
  });
});
