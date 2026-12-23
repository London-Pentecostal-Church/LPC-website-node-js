import { useState } from "react";
import { useUnsavedGuard } from "../../hooks/useUnsavedGuard.js";
import { DEFAULT_SITE_SETTINGS } from "../../config/site.js";
import { useSiteData } from "../../hooks/useSiteData.js";

/** Edits the message in the top bar, beside a desktop or phone preview. */
export default function SiteSettingsForm() {
  const { siteSettings, saveSiteSettings } = useSiteData();
  const [slogan, setSlogan] = useState(siteSettings.topbarSlogan);
  const [device, setDevice] = useState("desktop");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const message = slogan.trim() || DEFAULT_SITE_SETTINGS.topbarSlogan;

  const changed = message !== siteSettings.topbarSlogan;
  useUnsavedGuard(changed);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setStatus("Publishing header message…");
    try {
      await saveSiteSettings({ topbarSlogan: slogan });
      setStatus("Header message published.");
    } catch (error) {
      setStatus(error.message || "Could not publish the header message.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-form header-message-studio" id="site-settings-form" onSubmit={submit}>
      <div className="header-message-layout">
        <div>
          <label>
            Message
            <input
              name="topbarSlogan"
              onChange={(event) => setSlogan(event.target.value)}
              placeholder={DEFAULT_SITE_SETTINGS.topbarSlogan}
              type="text"
              value={slogan}
            />
            <small>{slogan.length} characters</small>
          </label>
          <p className="vs-help">
            Shown at the very top of every page. Leave it empty to use the standard message.
          </p>
        </div>
        <aside>
          <div aria-label="Header preview device" className="header-preview-devices" role="group">
            {[["desktop", "Computer"], ["phone", "Phone"]].map(([value, label]) => (
              <button aria-pressed={device === value} key={value} onClick={() => setDevice(value)} type="button">
                {label}
              </button>
            ))}
          </div>
          <div className="header-message-preview" data-device={device} data-header-preview="">
            <p>{message}</p>
            <div>
              <img alt="" src="./assets/images/brand/lpc-logo.png" />
              <strong>London Pentecostal Church</strong>
              <span aria-hidden="true">☰</span>
            </div>
          </div>
          <small className="header-preview-note">
            How the message will look.
          </small>
        </aside>
      </div>
      <div className="header-publish-bar">
        <div>
          <strong>{changed ? "Unsaved changes" : "All changes saved"}</strong>
          <p role="status">{status}</p>
        </div>
        <button className="btn btn--gold" disabled={saving} type="submit">
          {saving ? "Publishing…" : "Save Header Message"}
        </button>
      </div>
    </form>
  );
}
