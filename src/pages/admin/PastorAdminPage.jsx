import { useState } from "react";
import { Link } from "react-router";
import { useSiteData } from "../../hooks/useSiteData.js";
import { useUnsavedGuard } from "../../hooks/useUnsavedGuard.js";
import { matchesQuery, pastorProfileGaps } from "../../lib/admin.js";
import { pastorInitials } from "../../lib/pastors.js";
import AssetPickerInput from "../../components/admin/AssetPickerInput.jsx";

/** Edit associate pastor profiles; all changes are saved together. */
export default function PastorAdminPage() {
  const { pastorConfig, savePastors } = useSiteData();
  const [profiles, setProfiles] = useState(() => structuredClone(pastorConfig.people));
  const [expanded, setExpanded] = useState(() =>
    new Set(
      Object.entries(profiles)
        .filter(([, profile]) => !profile.name)
        .map(([id]) => id),
    ),
  );
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [incompleteOnly, setIncompleteOnly] = useState(false);
  useUnsavedGuard(dirty);
  const gaps = Object.fromEntries(Object.entries(profiles).map(([id, person]) => [id, pastorProfileGaps(person)]));
  // A profile being edited stays in the list even once it is complete.
  const visible = Object.entries(profiles).filter(
    ([id, person]) => !person.name || (matchesQuery(query, person.name, person.role) && (!incompleteOnly || gaps[id].length || expanded.has(id))),
  );

  function updateProfile(id, field, value) {
    setProfiles((current) => ({
      ...current,
      [id]: { ...current[id], [field]: value },
    }));
    setDirty(true);
    setMessage("");
  }

  function toggleExpanded(id, isOpen) {
    setExpanded((current) => {
      const next = new Set(current);
      if (isOpen) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function addProfile() {
    const id = `pastor-${window.crypto.randomUUID()}`;
    setProfiles((current) => ({
      ...current,
      [id]: { name: "", role: "Associate Pastor", image: "", intro: "" },
    }));
    toggleExpanded(id, true);
    setDirty(true);
    setMessage("");
  }

  function removeProfile(id) {
    if (!window.confirm("Remove this profile? Save all changes to update the website."))
      return;
    setProfiles((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    toggleExpanded(id, false);
    setDirty(true);
    setMessage("");
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("Saving pastors...");
    try {
      await savePastors(profiles);
      setDirty(false);
      setMessage("Pastors saved. Your website is updated.");
    } catch (error) {
      setMessage(error.message || "Could not save pastors.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="section pastor-admin-page">
      <div className="container">
        <div className="admin-panel__header">
          <div>
            <h1 className="section-title">Pastor profiles</h1>
            <p>Choose a pastor to change their photo, role or introduction, then save.</p>
          </div>
          <Link className="btn btn--outline" to="/pastors">View website profiles</Link>
        </div>
        <form
          className="admin-form"
          id="pastors-form"
          onInvalidCapture={(event) => {
            const card = event.target.closest("[data-pastor-id]");
            if (!card) return;
            setQuery("");
            setIncompleteOnly(false);
            toggleExpanded(card.dataset.pastorId, true);
          }}
          onSubmit={save}
        >
          <div className="pastor-admin-toolbar">
            <span>
              {Object.keys(profiles).length} profiles · {Object.values(gaps).filter((list) => list.length).length} to complete
            </span>
            <button className="btn btn--outline" onClick={addProfile} type="button">
              + Add pastor
            </button>
          </div>
          <div className="pastor-completion-filters">
            <label>
              Find a profile
              <input onChange={(event) => setQuery(event.target.value)} placeholder="Search name or role" type="search" value={query} />
            </label>
            <label>
              <input checked={incompleteOnly} onChange={(event) => setIncompleteOnly(event.target.checked)} type="checkbox" /> Only
              profiles to complete
            </label>
          </div>
          {!visible.length && <p>No matching profiles. Clear the search or completion filter.</p>}
          <div id="pastor-editor-list">
            {Object.entries(profiles).map(([id, profile], index) => {
              const initials = pastorInitials(profile.name);
              const update = (field) => (event) =>
                updateProfile(id, field, event.currentTarget.value);
              return (
                <details
                  className="pastor-admin-card"
                  data-pastor-id={id}
                  hidden={!visible.some(([key]) => key === id)}
                  key={id}
                  onToggle={(event) =>
                    toggleExpanded(id, event.currentTarget.open)
                  }
                  open={expanded.has(id)}
                >
                  <summary>
                    <span className="pastor-admin-portrait">
                      {profile.image && (
                        <img data-pastor-preview src={profile.image} alt="" />
                      )}
                      {!profile.image && (
                        <span data-pastor-initials>{initials}</span>
                      )}
                    </span>
                    <span className="pastor-admin-identity">
                      <strong data-pastor-title>
                        {profile.name || "New associate pastor"}
                      </strong>
                      <small data-pastor-role>
                        {profile.role || "Associate Pastor"}
                      </small>
                      <small data-complete={!gaps[id].length} data-pastor-completion="">
                        {gaps[id].length ? `Add: ${gaps[id].join(" · ")}` : "Profile complete"}
                      </small>
                    </span>
                    <span className="pastor-admin-edit-label">Edit details</span>
                  </summary>
                  <div className="pastor-editor">
                    <div className="pastor-admin-basics">
                      <label>
                        Name
                        <input
                          autoFocus={index === Object.keys(profiles).length - 1 && !profile.name}
                          maxLength={150}
                          name="name"
                          onChange={update("name")}
                          required
                          value={profile.name || ""}
                        />
                      </label>
                      <label>
                        Role
                        <input
                          maxLength={150}
                          name="role"
                          onChange={update("role")}
                          required
                          value={profile.role || "Associate Pastor"}
                        />
                      </label>
                    </div>
                    <div aria-label="Profile photo" className="pastor-admin-photo-control admin-choice-group" role="group">
                      <strong>Profile photo</strong>
                      <AssetPickerInput
                        buttonLabel="Change photo"
                        inputType="hidden"
                        name="image"
                        onChange={(value) => updateProfile(id, "image", value)}
                        value={profile.image || ""}
                      />
                    </div>
                    <label>
                      Introduction
                      <textarea
                        maxLength={5000}
                        name="intro"
                        onChange={update("intro")}
                        placeholder="A short introduction for the website"
                        rows={3}
                        value={profile.intro || ""}
                      />
                    </label>
                    <div className="pastor-admin-card-actions">
                      <button
                        className="btn btn--outline"
                        onClick={() => removeProfile(id)}
                        type="button"
                      >
                        Remove profile
                      </button>
                      <button
                        className="btn btn--outline"
                        onClick={() => toggleExpanded(id, false)}
                        type="button"
                      >
                        Done editing
                      </button>
                    </div>
                  </div>
                </details>
              );
            })}
          </div>
          <div className="admin-form__actions pastor-admin-savebar">
            <span>{dirty ? "Unsaved changes" : "All changes saved"}</span>
            <button className="btn btn--gold" disabled={saving} type="submit">
              {saving ? "Saving..." : "Save all changes"}
            </button>
          </div>
          <p aria-live="polite" id="pastors-message" role="status">{message}</p>
        </form>
      </div>
    </section>
  );
}
