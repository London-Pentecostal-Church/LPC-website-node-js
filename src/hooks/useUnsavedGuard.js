import { useEffect } from "react";

const QUESTION = "You have changes that are not saved yet. Leave this page and lose them?";

/** Asks before a link, reload or closed tab throws away unsaved admin edits. */
export function useUnsavedGuard(changed) {
  useEffect(() => {
    if (!changed) return undefined;
    const onUnload = (event) => event.preventDefault();
    // Runs before the router sees the click, so cancelling keeps the page.
    const onClick = (event) => {
      const link = event.target.closest?.("a[href]");
      if (!link || link.target === "_blank" || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (!/^#\//.test(new URL(link.href, window.location.href).hash)) return;
      if (window.confirm(QUESTION)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [changed]);
}
