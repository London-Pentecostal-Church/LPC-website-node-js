import { useRef } from "react";
import { usePageMotion } from "../../hooks/usePageMotion.js";
import Footer from "./Footer.jsx";

/** Standard page wrapper: content, then the footer, with scroll-reveal motion. */
export default function Page({ children, className = "", footer = true }) {
  const pageRef = useRef(null);
  usePageMotion(pageRef);
  return (
    <article className={`page ${className}`.trim()} ref={pageRef}>
      {children}
      {footer && <Footer />}
    </article>
  );
}
