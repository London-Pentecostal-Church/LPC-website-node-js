import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { prefersReducedMotion } from "../../lib/browser.js";

/** Gold reading-progress line and a back-to-top button. */
export default function ScrollChrome() {
  const { pathname } = useLocation();
  const barRef = useRef(null);
  const topRef = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let frame = 0;
    function update() {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      for (const element of [barRef.current, topRef.current]) element.style.setProperty("--progress", progress.toFixed(4));
      setVisible(window.scrollY > 700);
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    update();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [pathname]);

  return (
    <>
      <div aria-hidden="true" className="scroll-progress is-routing" key={pathname} ref={barRef} />
      <button
        aria-label="Back to top"
        className={`to-top${visible ? " is-visible" : ""}`}
        onClick={() => {
          window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "instant" : "smooth" });
          document.querySelector(".brand")?.focus({ preventScroll: true });
        }}
        ref={topRef}
        tabIndex={visible ? 0 : -1}
        type="button"
      >
        <svg aria-hidden="true" viewBox="0 0 48 48">
          <circle className="to-top__track" cx="24" cy="24" r="21" />
          <circle className="to-top__ring" cx="24" cy="24" pathLength="100" r="21" />
          <path d="M24 31V18m-6 6 6-6 6 6" />
        </svg>
      </button>
    </>
  );
}
