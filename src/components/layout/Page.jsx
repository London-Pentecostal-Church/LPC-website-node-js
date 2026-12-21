import { useRef } from "react";
import { usePageMotion } from "../../hooks/usePageMotion.js";
import Footer from "./Footer.jsx";

/** Standard page wrapper: content, then the footer, with scroll-reveal motion. */
export default function Page({ children, footer = true }) {
  const pageRef = useRef(null);
  usePageMotion(pageRef);
  return (
    <article className="page" ref={pageRef}>
      {children}
      {footer && <Footer />}
    </article>
  );
}
