import { useState } from "react";
import { useSiteData } from "../../hooks/useSiteData.js";
import { useUnsavedGuard } from "../../hooks/useUnsavedGuard.js";
import { newsletterFromForm, newsletterMeta, newsletterReview, sameNewsletter } from "../../lib/newsletter.js";
import ModalDialog from "../common/ModalDialog.jsx";
import AssetPickerInput from "./AssetPickerInput.jsx";

export function NewsletterDraftPreview({ draft }) {
  const meta = newsletterMeta(draft);
  return (
    <article className="newsletter-draft-card">
      {draft.image && <img alt={draft.imageAlt || draft.title} src={draft.image} />}
      <div>
        <p className="section-label">{draft.kicker || "Newsletter"}</p>
        <h3>{draft.title || "Your headline"}</h3>
        {meta && <p className="newsletter-draft-meta">{meta}</p>}
        <p className="newsletter-draft-body">{draft.body || "Your news will appear here as you write."}</p>
        {draft.ctaText && <span className="newsletter-draft-link">{draft.ctaText} →</span>}
      </div>
    </article>
  );
}

function Checklist({ draft }) {
  const { words, minutes, checks } = newsletterReview(draft);
  return (
    <section aria-label="Newsletter publishing checks" className="newsletter-checklist">
      <div>
        <strong>Before you publish</strong>
        <small>{words ? `${words} words · about ${minutes} min read` : "No article text yet"}</small>
      </div>
      <ul>
        {checks.map(({ label, ok, optional }) => (
          <li className={ok ? "is-complete" : "is-pending"} key={label}>
            <span aria-hidden="true">{ok ? "✓" : "○"}</span>
            {label}
            {optional && <small> (suggested)</small>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Edits the home page newsletter beside a live preview. */
export default function NewsletterForm() {
  const { newsletter: saved, saveNewsletter } = useSiteData();
  const [draft, setDraft] = useState(saved);
  const [mode, setMode] = useState("edit");
  const [reviewing, setReviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const set = (key) => (value) => setDraft((current) => ({ ...current, [key]: value }));
  const field = (key) => ({ name: key, onChange: (event) => set(key)(event.target.value), value: draft[key] });
  const changed = !sameNewsletter(draft, saved);

  useUnsavedGuard(changed);

  async function submit(event) {
    event.preventDefault();
    const news = newsletterFromForm(draft);
    if (Boolean(news.ctaText) !== Boolean(news.ctaHref)) {
      setStatus("Enter both link text and a destination, or leave both blank.");
      return;
    }
    setSaving(true);
    setStatus("Publishing newsletter…");
    try {
      await saveNewsletter(news);
      setStatus("Newsletter published on the home page.");
    } catch (error) {
      setStatus(error.message || "Could not publish the newsletter.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      className="admin-form newsletter-studio"
      data-newsletter-mode={mode}
      id="newsletter-form"
      onInvalid={() => setMode("edit")}
      onSubmit={submit}
    >
      <div aria-label="Newsletter view" className="newsletter-studio-switch" role="group">
        <button aria-pressed={mode === "edit"} onClick={() => setMode("edit")} type="button">
          Edit news
        </button>
        <button aria-pressed={mode === "preview"} onClick={() => setMode("preview")} type="button">
          Preview
        </button>
      </div>
      <div className="newsletter-studio-layout">
        <div className="newsletter-studio-fields">
          <label>
            Headline
            <input {...field("title")} placeholder="News & updates from LPC" required />
          </label>
          <label>
            News
            <textarea {...field("body")} maxLength={15000} placeholder="Share news and announcements for the church family" rows={8} />
          </label>
          <div aria-label="Photo" className="admin-choice-group" role="group">
            <strong>Photo (optional)</strong>
            <AssetPickerInput
              name="image"
              onChange={set("image")}
              placeholder="Choose an image or keep this a text announcement"
              value={draft.image}
            />
          </div>
          <label>
            Photo description
            <input {...field("imageAlt")} placeholder="What the photo shows, for people who cannot see it" />
          </label>
          <details className="newsletter-studio-options">
            <summary>Byline, edition &amp; optional link</summary>
            <label>
              Section label
              <input {...field("kicker")} placeholder="Newsletter" />
            </label>
            <div className="admin-hero-card__grid">
              <label>
                Published by (optional)
                <input {...field("author")} placeholder="LPC office" />
              </label>
              <label>
                Date / edition (optional)
                <input {...field("date")} placeholder="November 2026" />
              </label>
            </div>
            <label>
              Link text (optional)
              <input {...field("ctaText")} placeholder="Find out more" />
            </label>
            <label>
              Link destination (optional)
              <input {...field("ctaHref")} placeholder="#/contact or https://..." />
            </label>
          </details>
        </div>
        <aside aria-label="Newsletter preview" className="newsletter-studio-preview">
          <div className="newsletter-preview-heading">
            <h2>Reader preview</h2>
            <span>Updates as you type</span>
          </div>
          <Checklist draft={draft} />
          <NewsletterDraftPreview draft={draft} />
          <p className="newsletter-preview-note">Preview of your news content. The home page adapts the layout to the screen.</p>
        </aside>
      </div>
      <div className="newsletter-publish-bar">
        <div>
          <strong>{changed ? "Unsaved changes" : "All changes saved"}</strong>
          <p aria-live="polite" role="status">
            {status}
          </p>
        </div>
        <div className="image-draft-tools">
          <button className="btn btn--outline" disabled={!changed} onClick={() => setReviewing(true)} type="button">
            Review changes
          </button>
          <button className="btn btn--outline" disabled={!changed || saving} onClick={() => setDraft(saved)} type="button">
            Undo changes
          </button>
          <button className="btn btn--gold" disabled={saving} type="submit">
            {saving ? "Publishing…" : "Publish newsletter"}
          </button>
        </div>
      </div>
      {reviewing && (
        <ModalDialog className="admin-review-dialog" labelledBy="newsletter-review-title" onClose={() => setReviewing(false)}>
          <header>
            <h2 id="newsletter-review-title">Review newsletter changes</h2>
            <button className="btn btn--outline" data-autofocus onClick={() => setReviewing(false)} type="button">
              Close
            </button>
          </header>
          <div className="admin-review-grid">
            <section>
              <h3>Saved edition</h3>
              <NewsletterDraftPreview draft={saved} />
            </section>
            <section>
              <h3>Your draft</h3>
              <NewsletterDraftPreview draft={draft} />
            </section>
          </div>
        </ModalDialog>
      )}
    </form>
  );
}
