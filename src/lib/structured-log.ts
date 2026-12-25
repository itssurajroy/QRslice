/**
 * Structured JSON logger with automatic redaction of secret/PII-like fields.
 */
const REDACTED_KEYS = /secret|token|password|authorization|cookie|api[-_]?key|hash/i;

export function redactFields(meta: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    out[k] = REDACTED_KEYS.test(k) ? "[REDACTED]" : v;
  }
  return out;
}

export function logJson(
  level: "info" | "warn" | "error",
  event: string,
  meta: Record<string, unknown> = {},
): string {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    event,
    ...redactFields(meta),
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
  return line;
}
