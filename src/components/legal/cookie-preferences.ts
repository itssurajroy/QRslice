/**
 * Utility helper to trigger opening the Cookie Preferences dialog from anywhere in the app
 */
export function openCookiePreferences() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("open-cookie-settings"));
  }
}
