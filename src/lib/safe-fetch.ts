/**
 * Safe fetch wrapper with explicit timeout (default 10s) and optional retry
 * for transient network/5xx failures. Never logs request bodies or headers.
 */
export interface SafeFetchOptions extends RequestInit {
  timeoutMs?: number;
  retries?: number;
}

export async function fetchWithTimeout(
  url: string,
  options: SafeFetchOptions = {},
): Promise<Response> {
  const { timeoutMs = 10_000, retries = 0, ...init } = options;
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      if (res.status >= 500 && attempt < retries) {
        continue;
      }
      return res;
    } catch (err) {
      lastError = err;
      if (attempt >= retries) throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Request failed");
}
