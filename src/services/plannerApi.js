// Weekly planner API (/api/volunteers). No personal data is stored in the
// browser: every view is loaded from the server.

/**
 * GET when `body` is omitted, otherwise POST JSON. Failures throw an Error
 * carrying the HTTP `status` and any `conflict` the server reported.
 */
export async function plannerApi(path = "", body) {
  const response = await fetch("/api/volunteers" + path, {
    cache: "no-store",
    ...(body
      ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }
      : {}),
  });
  const value = await response.json();
  if (!response.ok)
    throw Object.assign(new Error(value.error || "Unable to complete the request."), {
      status: response.status,
      conflict: value.conflict,
    });
  return value;
}

/** Website branch settings (names and colours), or null if unavailable. */
export async function fetchPlannerBranches() {
  try {
    const response = await fetch("/api/branches");
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}
