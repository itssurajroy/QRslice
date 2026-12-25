/**
 * Minimal in-memory circuit breaker for external API calls (Razorpay, Resend).
 * States: closed -> open (after failureThreshold) -> half-open (after cooldownMs) -> closed.
 * Does not log request payloads, headers, or secrets.
 */
export type BreakerState = "closed" | "open" | "half-open";

export class CircuitBreaker {
  private failures = 0;
  private state: BreakerState = "closed";
  private openedAt = 0;

  constructor(
    private readonly failureThreshold = 5,
    private readonly cooldownMs = 30_000,
    private readonly now: () => number = () => Date.now(),
  ) {}

  getState(): BreakerState {
    if (this.state === "open" && this.now() - this.openedAt >= this.cooldownMs) {
      this.state = "half-open";
    }
    return this.state;
  }

  async execute<T>(fn: () => Promise<T>, fallback?: () => T | Promise<T>): Promise<T> {
    const current = this.getState();
    if (current === "open") {
      if (fallback) return fallback();
      throw new Error("Service temporarily unavailable (circuit open).");
    }

    try {
      const result = await fn();
      this.failures = 0;
      this.state = "closed";
      return result;
    } catch (err) {
      this.failures += 1;
      if (this.failures >= this.failureThreshold || current === "half-open") {
        this.state = "open";
        this.openedAt = this.now();
      }
      if (fallback) return fallback();
      throw err;
    }
  }
}
