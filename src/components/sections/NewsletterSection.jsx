import { useState } from "react";
import { useSiteData } from "../../hooks/useSiteData.js";
import { hasNews, newsletterMeta } from "../../lib/newsletter.js";
import ModalDialog from "../common/ModalDialog.jsx";
import ShareCardDialog from "./ShareCardDialog.jsx";

/** The published newsletter. Nothing is shown until there is news or an image. */
export default function NewsletterSection() {
  const { newsletter: news } = useSiteData();
  const [open, setOpen] = useState("");
  if (!hasNews(news)) return null;
  const meta = newsletterMeta(news);
  const alt = news.imageAlt || news.title;
  const close = () => setOpen("");

  return (
    <section aria-labelledby="newsletter-title" className="section section--tight section--newsletter">
      <div className="container">
        <article className={`newsletter-card${news.image ? " newsletter-card--image" : ""}`}>
          {news.image && (
            <button
              aria-haspopup="dialog"
              aria-label="Enlarge newsletter image"
              className="newsletter-image-button"
              onClick={() => setOpen("image")}
              type="button"
            >
              <img alt={alt} className="newsletter-image" loading="lazy" src={news.image} />
              <span className="newsletter-image-hint">Tap to enlarge ↗</span>
            </button>
          )}
          <div className="newsletter-content">
            <p className="section-label">{news.kicker}</p>
            <h2 className="section-title" id="newsletter-title">
              {news.title}
            </h2>
            {meta && <p className="newsletter-meta">{meta}</p>}
            {news.body && <div className="newsletter-body">{news.body}</div>}
            {news.ctaText && news.ctaHref && (
              <a className="btn btn--outline" href={news.ctaHref}>
                {news.ctaText}
              </a>
            )}
            {news.body.trim() && (
              <button className="newsletter-share" onClick={() => setOpen("share")} type="button">
                <svg aria-hidden="true" fill="none" height="18" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="18">
                  <path d="M12 15V3.5M7.5 8 12 3.5 16.5 8M5 13v5.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V13" />
                </svg>
                <span>Share as a card</span>
              </button>
            )}
          </div>
        </article>
      </div>
      {open === "share" && <ShareCardDialog news={news} onClose={close} />}
      {open === "image" && (
        <ModalDialog aria-label="Newsletter image" className="newsletter-viewer" onClose={close}>
          <button aria-label="Close image viewer" className="newsletter-viewer-close" data-autofocus onClick={close} type="button">
            Close ✕
          </button>
          <img alt={alt} src={news.image} />
        </ModalDialog>
      )}
    </section>
  );
}
