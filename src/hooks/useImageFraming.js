import { useEffect } from "react";

function frameFor(image, framing) {
  const path = new URL(image.getAttribute("src") || "", window.location.href).pathname;
  return Object.entries(framing).find(([key]) => new URL(key, window.location.href).pathname === path)?.[1];
}

function applyFrame(image, framing) {
  if (image.dataset.framePreview !== undefined) return;
  const frame = frameFor(image, framing);
  if (!frame) return;
  image.style.setProperty("object-fit", frame.fit, "important");
  image.style.setProperty("object-position", `${frame.x}% calc(${frame.y}% + ${frame.offsetY || "0"}px)`, "important");
}

/**
 * Applies the saved per-image crop ("Edit framing" in the asset library) to
 * every matching <img> on the page, including images that load later.
 * `revision` should change whenever the page content changes.
 */
export function useImageFraming(framing, revision) {
  useEffect(() => {
    document.querySelectorAll("img").forEach((image) => applyFrame(image, framing));
    const onLoad = (event) => {
      if (event.target.tagName === "IMG") applyFrame(event.target, framing);
    };
    document.addEventListener("load", onLoad, true);
    return () => document.removeEventListener("load", onLoad, true);
  }, [framing, revision]);
}
