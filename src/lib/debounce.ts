/**
 * Minimal debounce utility for client-side search inputs.
 */
export function debounce<T extends (...args: never[]) => void>(fn: T, delayMs = 200) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delayMs);
  };
}
