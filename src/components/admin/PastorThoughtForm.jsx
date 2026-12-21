import { useState } from "react";
import { Link } from "react-router";
import { useSiteData } from "../../hooks/useSiteData.js";

function Field({ label, name, placeholder, defaultValue }) {
  return (
    <label>
      {label}
      <input defaultValue={defaultValue} name={name} placeholder={placeholder} type="text" />
    </label>
  );
}

/** Edits the pastor's thought shown in the Watch page hero. */
export default function PastorThoughtForm() {
  const { pastorThought: thought, savePastorThought } = useSiteData();
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setStatus("");
    try {
      await savePastorThought(Object.fromEntries(new FormData(event.currentTarget)));
      setStatus("Pastor’s thought published.");
    } catch (error) {
      setStatus(error.message || "Could not publish pastor thought.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-form" id="pastor-thought-form" onSubmit={submit}>
      <Field defaultValue={thought.kicker} label="Kicker" name="kicker" placeholder="Pastor's Thought" />
      <Field defaultValue={thought.title} label="Title" name="title" placeholder="A word of encouragement for this week" />
      <label>
        Thought / Encouragement
        <textarea defaultValue={thought.body} name="body" placeholder="Write the pastoral thought here..." rows={6} />
      </label>
      <div className="admin-hero-card__grid">
        <Field defaultValue={thought.author} label="Author" name="author" placeholder="Pr Sam John" />
        <Field defaultValue={thought.date} label="Date / Season" name="date" placeholder="Sunday 16 June" />
      </div>
      <div className="admin-hero-card__grid">
        <Field defaultValue={thought.ctaText} label="Button Text" name="ctaText" placeholder="Watch Sermons" />
        <Field defaultValue={thought.ctaHref} label="Button Link" name="ctaHref" placeholder="#/watch" />
      </div>
      {status && (
        <p className="admin-form__message" role={saving ? "status" : "alert"}>
          {status}
        </p>
      )}
      <div className="admin-form__actions">
        <button className="btn btn--gold" disabled={saving} type="submit">
          {saving ? "Publishing…" : "Publish Thought"}
        </button>
        <Link className="btn btn--light" to="/watch">
          View Watch Page
        </Link>
      </div>
    </form>
  );
}
