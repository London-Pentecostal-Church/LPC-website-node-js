import { useEffect } from "react";

const REVEAL_TARGETS =
  ".section-heading, .branch-tile, .media-section__header, .media-section__body, .social-card, .team-ribbon, .welcome-banner, .info-card, .content-card, .about-reveal, .ministry-reveal, .youth-reveal, .pastors-reveal, .watch-reveal, .contact-reveal, .visit-reveal";

/**
 * Scroll effects for a page: a shadow on the sticky header, a gentle hero
 * parallax, and sections that fade in as they scroll into view. Respects
 * prefers-reduced-motion.
 */
export function usePageMotion(pageRef) {
  useEffect(() => {
    const page = pageRef.current;
    if (!page) return undefined;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const header = document.getElementById("site-header");
    const hero = page.querySelector(".hero");
    const targets = page.querySelectorAll(REVEAL_TARGETS);
    let observer = null;
    let frame = 0;

    function update() {
      frame = 0;
      header?.classList.toggle("is-scrolled", window.scrollY > 60);
      if (hero && !preference.matches && window.innerWidth > 760) {
        const progress = Math.min(Math.max(window.scrollY, 0), hero.offsetHeight);
        hero.style.setProperty("--hero-drift", `${progress * 0.16}px`);
      } else hero?.style.setProperty("--hero-drift", "0px");
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    function configure() {
      observer?.disconnect();
      targets.forEach((el) => el.classList.remove("will-reveal", "is-revealed"));
      if (!preference.matches && "IntersectionObserver" in window) {
        observer = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              entry.target.classList.add("is-revealed");
              observer.unobserve(entry.target);
            }
          },
          { threshold: 0.08, rootMargin: "0px 0px -24px 0px" },
        );
        targets.forEach((el) => {
          // Above-the-fold content stays visible; only upcoming sections reveal.
          if (el.getBoundingClientRect().top < window.innerHeight - 24) return;
          el.classList.add("will-reveal");
          const index = Array.from(el.parentElement.children).indexOf(el);
          el.style.setProperty("--reveal-delay", `${Math.min(index, 3) * 75}ms`);
          observer.observe(el);
        });
      }
      update();
    }

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    preference.addEventListener("change", configure);
    configure();
    return () => {
      observer?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      preference.removeEventListener("change", configure);
      header?.classList.remove("is-scrolled");
    };
  }, [pageRef]);
}
