import { useState } from "react";
import { Link } from "react-router";
import { useSiteData } from "../../hooks/useSiteData.js";
import { BRANCH_TEXT_FIELDS, getBranchEditorValues } from "../../lib/branches.js";
import { fetchBranchRecovery } from "../../services/api.js";
import AssetPickerInput from "../../components/admin/AssetPickerInput.jsx";
import Footer from "../../components/layout/Footer.jsx";

function prepareBranches(value) {
  return Object.fromEntries(
    Object.entries(value).map(([slug, branch]) => [slug, getBranchEditorValues(slug, branch)]),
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

  const textFields = [
    ["name", "Branch name", true],
    ["churchName", "Church name", true],
    ["subtitle", "Label"],
    ["youtubeUrl", "YouTube channel URL"],
    ["videoUrl", "YouTube video or livestream URL"],
    ["facebookUrl", "Facebook URL"],
    ["instagramUrl", "Instagram URL"],
  ];

  return (
    <section className="section">
      <div className="container">
        <Link to="/lpcadmin">Back to admin</Link>
        <h1 className="section-title">Manage branches</h1>
        <p>Add or remove branches and update their details. Save branches to publish your changes.</p>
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
            Export saved JSON
          </button>
          <label className="btn btn--outline">
            Import JSON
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
        <form
          className="admin-form"
          id="branches-form"
          onInvalidCapture={(event) => {
            const card = event.target.closest("[data-branch-slug]");
            if (card) setOpenSlug(card.dataset.branchSlug);
          }}
          onSubmit={save}
        >
          <div id="branch-editor-list">
            {Object.entries(branches).map(([slug, branch]) => (
              <details
                className="branch-editor-card"
                data-branch-slug={slug}
                key={slug}
                onToggle={(event) => {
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
                  <span>
                    <strong data-branch-title>{branch.name || "New branch"}</strong>
                    <small>{branch.churchName || "Add branch details"}</small>
                  </span>
                  <span className="branch-admin-colour-dot" aria-hidden="true" />
                  <span className="branch-editor-chevron">⌄</span>
                </summary>
                <div className="pastor-editor branch-editor-fields">
                  {textFields.map(([field, label, required]) => (
                    <label key={field}>
                      {label}
                      <input
                        maxLength={200}
                        name={field}
                        onChange={(event) =>
                          updateBranch(slug, field, event.currentTarget.value)
                        }
                        required={required}
                        value={branch[field] || ""}
                      />
                    </label>
                  ))}
                  <label>
                    Branch colour
                    <span className="admin-colour-control">
                      <input
                        aria-label="Choose branch colour"
                        name="color"
                        onChange={(event) =>
                          updateBranch(slug, "color", event.currentTarget.value)
                        }
                        type="color"
                        value={branch.color || "#1f59cb"}
                      />
                      <output data-colour-value>{branch.color || "#1f59cb"}</output>
                    </span>
                  </label>
                  {[
                    ["logo", "Logo"],
                    ["image", "Branch photo"],
                  ].map(([field, label]) => (
                    <label key={field}>
                      {label}
                      <AssetPickerInput
                        name={field}
                        onChange={(value) => updateBranch(slug, field, value)}
                        value={branch[field] || ""}
                      />
                    </label>
                  ))}
                  {[
                    ["summary", "Introduction"],
                    ["address", "Address"],
                    ["services", "Service times"],
                    ["contact", "Contact details"],
                  ].map(([field, label]) => (
                    <label key={field}>
                      {label}
                      <textarea
                        maxLength={5000}
                        name={field}
                        onChange={(event) =>
                          updateBranch(slug, field, event.currentTarget.value)
                        }
                        rows={3}
                        value={branch[field] || ""}
                      />
                    </label>
                  ))}
                  <h3>Watch dashboard and social links</h3>
                  <label>
                    Video playback
                    <select
                      name="autoplay"
                      onChange={(event) =>
                        updateBranch(slug, "autoplay", event.currentTarget.value)
                      }
                      value={branch.autoplay === "click" ? "click" : "silent"}
                    >
                      <option value="silent">Muted autoplay</option>
                      <option value="click">Play when clicked</option>
                    </select>
                  </label>
                  <p>
                    Paste a specific YouTube video or live link for the preview.
                    Channel links automatically preview the latest service; a
                    specific video link overrides this.
                  </p>
                  <Link to={`/branches/${slug}`}>View branch page</Link>
                  <Link to="/watch">View Watch dashboard</Link>
                  <button
                    className="btn btn--outline"
                    onClick={() => removeBranch(slug)}
                    type="button"
                  >
                    Remove branch
                  </button>
                </div>
              </details>
            ))}
          </div>
          <div className="admin-form__actions">
            <button className="btn btn--outline" onClick={addBranch} type="button">
              Add branch
            </button>
            <button className="btn btn--gold" disabled={saving} type="submit">
              {saving ? "Saving..." : "Save branches"}
            </button>
          </div>
          <p id="branches-message" role="status">{message}</p>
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
      <Footer />
    </>
  );
}
