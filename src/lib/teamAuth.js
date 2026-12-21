// Shared account landing and sign-out for the website admin and the weekly
// planner. Plain functions so Node tests can import them directly.

/** Where a signed-in person returns to, and which planner view opens first. */
export function landing(actor) {
  if (actor?.admin) return { href: "#/lpcadmin", label: "Main admin menu", view: "my-week" };
  if (actor?.manage?.includes("ministry")) return { href: "#/volunteers?view=pastoral", label: "Pastoral Planner", view: "pastoral" };
  if (actor?.manage?.includes("service")) return { href: "#/volunteers?view=choir", label: "Choir & Media", view: "choir" };
  if (actor) return { href: "#/volunteers?view=my-week", label: "My Week", view: "my-week" };
  return { href: "#/home", label: "Website home", view: "my-week" };
}

/**
 * Ends both the planner and the website admin session, confirms that no
 * session remains, then reloads the team sign-in screen. Throws (and stays on
 * the current page) if any step fails, so a retained session is never hidden.
 */
export async function signOut() {
  for (const path of ["/api/volunteers/logout", "/api/admin/logout"]) {
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    });
    if (!response.ok) throw new Error("Unable to sign out. Please try again.");
  }

  const response = await fetch("/api/volunteers/session", { cache: "no-store" });
  if (!response.ok || (await response.json()).actor) {
    throw new Error("Sign-out did not complete. Please try again.");
  }
  window.location.hash = "#/volunteers";
  window.location.reload();
}
