import { useState } from "react";
import { Link } from "react-router";
import { useSiteData } from "../../hooks/useSiteData.js";
import { useUnsavedGuard } from "../../hooks/useUnsavedGuard.js";
import { BRANCH_TEXT_FIELDS, branchVideoChoice, getBranchEditorValues } from "../../lib/branches.js";
import { branchVisitGaps, matchesQuery } from "../../lib/admin.js";
import { fetchBranchRecovery } from "../../services/api.js";
import AssetPickerInput from "../../components/admin/AssetPickerInput.jsx";

function prepareBranches(value) {
  return Object.fromEntries(
    Object.entries(value).map(([slug, branch]) => [slug, getBranchEditorValues(slug, branch)]),
  );
}

/** What visitors will see on the branch card, before it is published. */
export function BranchVisitorPreview({ branch }) {
  const rows = [
    ["When we meet", branch.services || "Service times to confirm"],
    ["Where to find us", branch.address || "Meeting location to confirm"],
    ["Local contact", branch.contact],
  ];
  return (
    <article className="branch-draft-card" style={{ "--draft-color": branch.color || "#173c53" }}>
      <p>Visitor card · unpublished preview</p>
      <h3>{branch.churchName || branch.name || "Your church"}</h3>
      {rows.map(
        ([label, value]) =>
          value && (
            <div key={label}>
              <strong>{label}</strong>
              <p style={{ whiteSpace: "pre-line" }}>{value}</p>
            </div>
          ),
      )}
    </article>
  );
}

const VIDEO_CHOICE = {
  latest: "Visitors see: the live service, or the latest one when nothing is live.",
  fixed: "Visitors see: this one video, all the time, even during a live service.",
  none: "Visitors see: the “Coming soon” scene. Add the YouTube channel URL to show live and latest services.",
  channel: "This is a channel address, not a single video, so it can’t be saved here. Put it in “YouTube channel URL” and leave this box blank.",
  invalid: "This isn’t a link to one YouTube video, so it can’t be saved here. Copy the link from the video’s Share button, or leave this box blank.",
};

/** The optional fixed video, with what the current choice shows visitors. */
function FixedVideoField({ slug, branch, onChange }) {
  const id = `video-${slug}`;
  const choice = branchVideoChoice(branch);
  const wrong = choice === "channel" || choice === "invalid";
  return (
    <div className="branch-video-field">
      <label htmlFor={id}>YouTube video or livestream URL (optional)</label>
      <input
        aria-describedby={`${id}-help ${id}-now`}
        aria-invalid={wrong || undefined}
        id={id}
        maxLength={200}
        name="videoUrl"
        onChange={(event) => onChange(event.currentTarget.value)}
        placeholder="Blank: live or latest service"
        value={branch.videoUrl || ""}
      />
      <ul id={`${id}-help`}>
        <li>
          <strong>Leave blank</strong> to show the live service, or the latest one from the channel.
        </li>
        <li>
          <strong>Add a link</strong> to always show that one video on the Watch page and the branch page.
        </li>
      </ul>
      <p className={wrong ? "is-wrong" : undefined} id={`${id}-now`} role="status">
        {VIDEO_CHOICE[choice]}
      </p>
      {branch.videoUrl && (
        <button className="btn btn--outline" onClick={() => onChange("")} type="button">
          Clear and show live or latest
        </button>
      )}
    </div>
  );
}

function BranchFields({ slug, branch, onChange, onRemove }) {
  const [previewing, setPreviewing] = useState(false);
  const update = (field) => (event) => onChange(field, event.currentTarget.value);
  const input = (field, label, required) => (
    <label key={field}>
      {label}
      <input maxLength={200} name={field} onChange={update(field)} required={required} value={branch[field] || ""} />
    </label>
  );
  const area = (field, label, placeholder, rows = 3) => (
    <label key={field}>
      {label}
      <textarea maxLength={5000} name={field} onChange={update(field)} placeholder={placeholder} rows={rows} value={branch[field] || ""} />
    </label>
  );
  return (
    <div className="pastor-editor branch-editor-fields">
      <div className="branch-essential-grid">
        {input("name", "Branch name", true)}
        {input("churchName", "Church name", true)}
        {area("address", "Address", "Hall or church name, street, town and postcode")}
        {area("services", "Service times", "One per line, for example:\nSunday Worship – Every Sunday from 4:30 PM", 5)}
        {area("contact", "Contact details")}
      </div>
      <button aria-expanded={previewing} className="btn btn--outline" onClick={() => setPreviewing((value) => !value)} type="button">
        {previewing ? "Hide visitor preview" : "Preview visitor card"}
      </button>
      {previewing && <BranchVisitorPreview branch={branch} />}
      <details className="branch-extra">
        <summary>Introduction, photos &amp; branding</summary>
        <div className="branch-extra-fields">
          {area("summary", "Introduction")}
          {input("subtitle", "Label")}
          <label>
            Branch colour
            <span className="admin-colour-control">
              <input aria-label="Choose branch colour" name="color" onChange={update("color")} type="color" value={branch.color || "#1f59cb"} />
              <output>{branch.color || "#1f59cb"}</output>
            </span>
          </label>
          {[["logo", "Logo"], ["image", "Branch photo"]].map(([field, label]) => (
            <div aria-label={label} className="admin-choice-group" key={field} role="group">
              <strong>{label}</strong>
              <AssetPickerInput name={field} onChange={(value) => onChange(field, value)} value={branch[field] || ""} />
            </div>
          ))}
        </div>
      </details>
      <details className="branch-extra">
        <summary>Watch &amp; social media</summary>
        <div className="branch-extra-fields">
          {input("youtubeUrl", "YouTube channel URL")}
          <FixedVideoField branch={branch} onChange={(value) => onChange("videoUrl", value)} slug={slug} />
          {input("facebookUrl", "Facebook URL")}
          {input("instagramUrl", "Instagram URL")}
          <label>
            Video playback
            <select name="autoplay" onChange={update("autoplay")} value={branch.autoplay === "click" ? "click" : "silent"}>
              <option value="silent">Muted autoplay</option>
              <option value="click">Play when clicked</option>
            </select>
          </label>
          <Link to="/watch">View Watch dashboard</Link>
        </div>
      </details>
      <div className="branch-card-actions">
        <Link to={`/branches/${encodeURIComponent(slug)}`}>View church page →</Link>
        <button className="btn btn--outline" onClick={onRemove} type="button">
          Remove branch
        </button>
      </div>
    </div>
  );
}

/**
 * Add, remove and edit branches. Saves send the revision they were loaded
 * from, so a concurrent edit elsewhere is rejected rather than overwritten.
 */
function BranchEditor() {
  const { branchConfig, branchRevision, saveBranches, recoverBranchDetails } = useSiteData();
  const [initial] = useState(() => ({
    config: structuredClone(branchConfig),
    editorBranches: prepareBranches(branchConfig.branches),
    revision: branchRevision,
  }));
  const [branches, setBranches] = useState(initial.editorBranches);
  const [savedConfig, setSavedConfig] = useState(initial.config);
  const [revision, setRevision] = useState(initial.revision);
  const [openSlug, setOpenSlug] = useState(
    () =>
      Object.entries(initial.editorBranches).find(([, branch]) => !branch.name)?.[0] ||
      null,
  );
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [recovery, setRecovery] = useState(null);
  const [recoveryStatus, setRecoveryStatus] = useState("");
  const [checkingRecovery, setCheckingRecovery] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [query, setQuery] = useState("");
  const [incompleteOnly, setIncompleteOnly] = useState(false);
  const gaps = Object.fromEntries(Object.entries(branches).map(([slug, branch]) => [slug, branchVisitGaps(branch)]));
  // A branch being edited stays in the list even once it is complete.
  const visible = Object.entries(branches).filter(
    ([slug, branch]) =>
      !branch.name ||
      (matchesQuery(query, branch.name, branch.churchName, branch.address, branch.services) &&
        (!incompleteOnly || gaps[slug].length || openSlug === slug)),
  );

  const changed = JSON.stringify(branches) !== JSON.stringify(prepareBranches(savedConfig.branches));
  useUnsavedGuard(changed);

  function updateBranch(slug, field, value) {
    setBranches((current) => ({
      ...current,
      [slug]: { ...current[slug], [field]: value },
    }));
    setMessage("");
  }

  function addBranch() {
    const slug = `branch-${window.crypto.randomUUID()}`;
    setBranches((current) => ({
      ...current,
      [slug]: getBranchEditorValues(slug, {}),
    }));
    setOpenSlug(slug);
    setMessage("");
  }

  function removeBranch(slug) {
    if (!window.confirm("Remove this branch? Save branches to publish the change."))
      return;
    setBranches((current) => {
      const next = { ...current };
      delete next[slug];
      return next;
    });
    setOpenSlug((current) => (current === slug ? null : current));
    setMessage("");
  }

  async function checkRecovery() {
    setCheckingRecovery(true);
    setRecoveryStatus("Checking saved backups...");
    setRecovery(null);
    try {
      setRecovery(await fetchBranchRecovery());
      setRecoveryStatus("");
    } catch (error) {
      setRecoveryStatus(error.message || "Could not read backups.");
    } finally {
      setCheckingRecovery(false);
    }
  }

  async function recoverDetails() {
    if (!recovery) return;
    setRecovering(true);
    setRecoveryStatus("Recovering missing details...");
    try {
      const result = await recoverBranchDetails(recovery);
      setSavedConfig(result.config);
      setBranches(prepareBranches(result.config.branches));
      setRevision(result.revision);
      setOpenSlug(null);
      setRecoveryStatus(
        `Recovered and saved ${recovery.changes.length} missing fields. Existing populated details were preserved.`,
      );
      setRecovery(null);
    } catch (error) {
      setRecoveryStatus(error.message || "Could not recover branch details.");
    } finally {
      setRecovering(false);
    }
  }

  function exportBranches() {
    const blob = new Blob([JSON.stringify(savedConfig, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "branches.json";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importBranches(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (
        !data.branches ||
        typeof data.branches !== "object" ||
        Array.isArray(data.branches) ||
        Object.keys(data.branches).length > 50
      )
        throw new Error("Choose a branch JSON export.");
      for (const [slug, branch] of Object.entries(data.branches))
        if (!/^[a-z0-9-]{1,100}$/.test(slug) || !branch || typeof branch !== "object")
          throw new Error("Invalid branch data.");
      setBranches(prepareBranches(data.branches));
      setOpenSlug(Object.keys(data.branches)[0] || null);
      setMessage("Imported for review. Save branches to apply.");
    } catch (error) {
      setMessage(error.message || "Could not import branch data.");
    } finally {
      input.value = "";
    }
  }

  async function save(event) {
    event.preventDefault();
    const wrong = Object.entries(branches).find(([, branch]) => ["channel", "invalid"].includes(branchVideoChoice(branch)));
    if (wrong) {
      setOpenSlug(wrong[0]);
      setMessage(`Not saved. Check “YouTube video or livestream URL” for ${wrong[1].name || "the new branch"}, under Watch & social media.`);
      return;
    }
    setSaving(true);
    setMessage("Saving branches...");
    try {
      const branchValues = Object.fromEntries(
        Object.entries(branches).map(([slug, branch]) => {
          const value = { ...(savedConfig.branches[slug] || {}), ...branch };
          for (const field of BRANCH_TEXT_FIELDS) value[field] = String(branch[field] || "").trim();
          return [slug, value];
        }),
      );
      const result = await saveBranches(branchValues, revision);
      setSavedConfig(result.config);
      setBranches(prepareBranches(result.config.branches));
      setRevision(result.revision);
      setMessage("Branches saved. Your website is updated.");
    } catch (error) {
      setMessage(error.message || "Could not save branches.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="section branch-studio">
      <div className="container">
        <header className="branch-studio-heading">
          <p className="section-label">Church information</p>
          <h1 className="section-title">Church branches</h1>
          <p>Choose a church to change its address, service times, photos and links.</p>
        </header>
        <details className="branch-data-tools">
        <summary>Backups &amp; data transfer</summary>
        <div className="admin-form__actions">
          <button
            className="btn btn--outline"
            disabled={checkingRecovery}
            onClick={checkRecovery}
            type="button"
          >
            {checkingRecovery ? "Checking backups..." : "Check backups for missing details"}
          </button>
          <button className="btn btn--outline" onClick={exportBranches} type="button">
            Download a copy
          </button>
          <label className="btn btn--outline">
            Load a copy
            <input
              accept=".json,application/json"
              hidden
              onChange={importBranches}
              type="file"
            />
          </label>
        </div>
        <div aria-live="polite" id="branch-recovery">
          {recoveryStatus && <p role="status">{recoveryStatus}</p>}
          {recovery && (
            <>
              <p>
                Checked {recovery.backupsChecked} backups. {recovery.changes.length}{" "}
                missing fields can be recovered.
              </p>
              {recovery.changes.map((change, index) => (
                <article key={`${change.branch}-${change.field}-${index}`}>
                  <h3>{change.branch} · {change.field}</h3>
                  <p style={{ whiteSpace: "pre-wrap" }}>{change.value}</p>
                  <small>Saved in {change.backup}</small>
                </article>
              ))}
              {recovery.changes.length > 0 ? (
                <button
                  className="btn btn--gold"
                  disabled={recovering}
                  onClick={recoverDetails}
                  type="button"
                >
                  {recovering ? "Recovering..." : "Recover these missing details"}
                </button>
              ) : (
                <p>No earlier saved values were found for the blank fields.</p>
              )}
            </>
          )}
        </div>
        </details>
        <form
          className="admin-form"
          id="branches-form"
          onInvalidCapture={(event) => {
            const card = event.target.closest("[data-branch-slug]");
            if (!card) return;
            setQuery("");
            setIncompleteOnly(false);
            setOpenSlug(card.dataset.branchSlug);
            // The field may sit in a closed part of the card.
            const part = event.target.closest(".branch-extra");
            if (part) part.open = true;
          }}
          onSubmit={save}
        >
          <div className="branch-completion-filters">
            <label>
              Find a church
              <input onChange={(event) => setQuery(event.target.value)} placeholder="Church, town or address" type="search" value={query} />
            </label>
            <label>
              <input checked={incompleteOnly} onChange={(event) => setIncompleteOnly(event.target.checked)} type="checkbox" /> Only
              missing visitor details
            </label>
          </div>
          <p role="status">
            Showing {visible.length} of {Object.keys(branches).length} churches ·{" "}
            {Object.values(gaps).filter((list) => list.length).length} need visitor details overall
          </p>
          {!visible.length && <p>No matching churches. Clear the search or completion filter.</p>}
          <div id="branch-editor-list">
            {Object.entries(branches).map(([slug, branch]) => (
              <details
                className="branch-editor-card"
                data-branch-slug={slug}
                hidden={!visible.some(([key]) => key === slug)}
                key={slug}
                onToggle={(event) => {
                  if (event.target !== event.currentTarget) return;
                  const isOpen = event.currentTarget.open;
                  setOpenSlug((current) =>
                    isOpen ? slug : current === slug ? null : current,
                  );
                }}
                open={openSlug === slug}
                style={{ "--branch-color": branch.color || "#1f59cb" }}
              >
                <summary>
                  <span className="branch-editor-icon">
                    {branch.logo ? <img src={branch.logo} alt="" /> : "⌂"}
                  </span>
                  <span className="branch-card-identity">
                    <strong data-branch-title>{branch.name || "New branch"}</strong>
                    <small>{branch.churchName || "Add church details"}</small>
                    <span className="branch-readiness" data-branch-readiness="" data-ready={!gaps[slug].length}>
                      {gaps[slug].length ? `${gaps[slug].join(" + ")} missing` : "Visit details ready"}
                    </span>
                  </span>
                  <span className="branch-editor-chevron">⌄</span>
                </summary>
                <BranchFields
                  branch={branch}
                  onChange={(field, value) => updateBranch(slug, field, value)}
                  onRemove={() => removeBranch(slug)}
                  slug={slug}
                />
              </details>
            ))}
          </div>
          <div className="branch-publish-bar">
            <div>
              <strong>{changed ? "Unsaved changes" : "All changes saved"}</strong>
              <p id="branches-message" role="status">{message || (changed ? "Visitors will see them once you save." : "")}</p>
            </div>
            <div className="branch-publish-actions">
              <button className="btn btn--outline" onClick={addBranch} type="button">
                Add branch
              </button>
              <button className="btn btn--gold" disabled={saving} type="submit">
                {saving ? "Saving..." : "Save branches"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}

export default function BranchAdminPage() {
  const { branchRevision, branchLoadError } = useSiteData();
  return (
    <>
      {branchRevision ? (
        <BranchEditor />
      ) : (
        <section className="section">
          <div className="container">
            <h1>Branch data unavailable</h1>
            <p>{branchLoadError} Editing is disabled to protect your saved details. Reload and try again.</p>
          </div>
        </section>
      )}
    </>
  );
}
