import { useState } from "react";
import { useSiteData } from "../../hooks/useSiteData.js";

/** Edits the slogan in the top bar above the main navigation. */
export default function SiteSettingsForm() {
  const { siteSettings, saveSiteSettings } = useSiteData();
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setStatus("");
    try {
      await saveSiteSettings(Object.fromEntries(new FormData(event.currentTarget)));
      setStatus("Header message saved.");
    } catch (error) {
      setStatus(error.message || "Could not save site settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-form" id="site-settings-form" onSubmit={submit}>
      <label>
        Top bar slogan
        <input
          defaultValue={siteSettings.topbarSlogan}
          name="topbarSlogan"
          placeholder="Celebrating 25 Years of God's Faithfulness"
          type="text"
        />
        <span>This controls the small message above the main navigation.</span>
      </label>
      {status && (
        <p className="admin-form__message" role={saving ? "status" : "alert"}>
          {status}
        </p>
      )}
      <div className="admin-form__actions">
        <button className="btn btn--gold" disabled={saving} type="submit">
          {saving ? "Saving…" : "Save Header Message"}
        </button>
      </div>
    </form>
  );
}
