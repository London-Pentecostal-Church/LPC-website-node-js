import { DEFAULT_NEWSLETTER } from "../config/site.js";

export const NEWSLETTER_FIELDS = Object.keys(DEFAULT_NEWSLETTER);

const text = (value) => String(value || "").trim();

/**
 * The saved newsletter. It shares its record with the former pastor's thought,
 * so published text is kept and only that feature's stock wording is replaced.
 */
export function resolveNewsletter(saved) {
  const news = { ...DEFAULT_NEWSLETTER, ...(saved || {}) };
  if (["Pastor's Thought", "Pastor’s thought"].includes(news.kicker)) news.kicker = DEFAULT_NEWSLETTER.kicker;
  if (news.title === "A word of encouragement for this week.") news.title = DEFAULT_NEWSLETTER.title;
  if (news.ctaText === "Watch Sermons" && news.ctaHref === "#/watch") news.ctaText = news.ctaHref = "";
  return news;
}

/** Trimmed fields, with the standard label and headline when left blank. */
export function newsletterFromForm(values) {
  return Object.fromEntries(NEWSLETTER_FIELDS.map((key) => [key, text(values[key]) || DEFAULT_NEWSLETTER[key]]));
}

export const hasNews = (news) => Boolean(news.body.trim() || news.image.trim());
export const newsletterMeta = (news) => [news.author, news.date].filter(Boolean).join(" · ");
export const sameNewsletter = (a, b) => NEWSLETTER_FIELDS.every((key) => text(a[key]) === text(b[key]));

/** Word count, reading time and the checks shown before publishing. */
export function newsletterReview(draft) {
  const words = text(draft.body).split(/\s+/).filter(Boolean).length;
  const checks = [
    { label: "Article heading", ok: Boolean(text(draft.title)) },
    { label: "News text", ok: words > 0 },
    { label: "Link text and destination paired", ok: Boolean(text(draft.ctaText)) === Boolean(text(draft.ctaHref)) },
  ];
  if (draft.image) checks.push({ label: "Image description", ok: Boolean(text(draft.imageAlt)), optional: true });
  return { words, minutes: Math.max(1, Math.ceil(words / 200)), checks };
}
