// Small values kept only in this browser. Private windows may refuse storage,
// so every feature must also work when nothing is remembered.
const PREFIX = "lpc.";

export function readDevice(key) {
  try {
    return window.localStorage.getItem(PREFIX + key) || "";
  } catch {
    return "";
  }
}

export function writeDevice(key, value) {
  try {
    if (value) window.localStorage.setItem(PREFIX + key, value);
    else window.localStorage.removeItem(PREFIX + key);
  } catch {
    // The choice still applies until the page is closed.
  }
}

/** The saved visit plan, or null once that service has finished. */
export function readVisit(now = Date.now()) {
  try {
    const plan = JSON.parse(readDevice("visit") || "null");
    if (!plan?.slug) return null;
    return plan.end && Date.parse(plan.end) < now ? null : plan;
  } catch {
    return null;
  }
}
