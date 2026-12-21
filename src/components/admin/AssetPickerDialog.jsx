import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { deleteAsset, fetchAssets, setAssetProtection, uploadAsset } from "../../services/api.js";

function ProtectionActions({ item, busy, onProtect, onDelete }) {
  if (item.protection === "protected") return <span className="asset-picker__protected">Protected Asset</span>;
  if (item.protection === "user-protected")
    return (
      <>
        <span className="asset-picker__protected">User protected</span>
        <button className="asset-picker__delete" disabled={busy} onClick={() => onProtect(item.path, false)} type="button">
          Unprotect
        </button>
      </>
    );
  return (
    <>
      <button className="asset-picker__delete" disabled={busy} onClick={() => onProtect(item.path, true)} type="button">
        Protect
      </button>
      <button className="asset-picker__delete" disabled={busy} onClick={() => onDelete(item.path)} type="button">
        Delete
      </button>
    </>
  );
}

/**
 * Modal media library for choosing, uploading, protecting or deleting an
 * image or video. Calls `onSelect(path)` with the chosen file.
 */
export default function AssetPickerDialog({ type, currentValue, onSelect, onClose }) {
  const pickerType = type === "video" ? "video" : "image";
  const [items, setItems] = useState(null);
  const [status, setStatus] = useState("Loading assets...");
  const [uploadsOnly, setUploadsOnly] = useState(false);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    setItems(null);
    setStatus("Loading latest assets...");
    try {
      const assets = await fetchAssets();
      setItems(pickerType === "video" ? assets.videos || [] : assets.images || []);
      setStatus("");
    } catch (error) {
      setStatus(`Could not load assets. ${error.message || ""}`);
    }
  }, [pickerType]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function run(action, failurePrefix) {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      setItems(null);
      setStatus(`${failurePrefix} ${error.message || ""}`);
    } finally {
      setBusy(false);
    }
  }

  const protect = (path, protectedValue) =>
    run(async () => {
      await setAssetProtection(path, protectedValue);
      await refresh();
    }, "Protection update failed.");

  const remove = (path) => {
    if (!window.confirm("Delete this media file? This cannot be undone.")) return;
    void run(async () => {
      await deleteAsset(path);
      if (currentValue === path) onSelect("", { keepOpen: true });
      await refresh();
    }, "Delete failed.");
  };

  async function upload(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setItems(null);
    setStatus(`Uploading ${file.name}...`);
    try {
      const payload = await uploadAsset(file, pickerType);
      onSelect(payload.path);
    } catch (error) {
      setStatus(`Upload failed. ${error.message || ""}`);
      input.value = "";
    }
  }

  const editableCount = items?.filter((item) => !item.protected).length || 0;
  const visible = uploadsOnly ? items?.filter((item) => !item.protected) : items;
  const label = pickerType === "video" ? "video" : "image";

  return createPortal(
    <div className="asset-picker" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div className="asset-picker__dialog" role="dialog" aria-modal="true" aria-label={`Select ${pickerType}`}>
        <div className="asset-picker__header">
          <div>
            <strong>Select {label}</strong>
            <span>
              Choose an existing file. Files used by website JSON are Protected Asset by default and cannot be
              unprotected.
            </span>
          </div>
          <div className="asset-picker__actions">
            <label className="asset-picker__upload">
              Upload {label}
              <input
                accept={pickerType === "video" ? ".mp4,.webm,.mov,.m4v,video/*" : ".jpg,.jpeg,.png,.webp,.svg,image/*"}
                data-asset-upload
                onChange={upload}
                type="file"
              />
            </label>
            <button className="asset-picker__refresh" onClick={() => void refresh()} type="button">
              Refresh
            </button>
            <button aria-label="Close asset picker" className="asset-picker__close" onClick={onClose} type="button">
              Close
            </button>
          </div>
        </div>
        <div className="asset-picker__content">
          {!items ? (
            <p className="asset-picker__status">{status}</p>
          ) : (
            <>
              <div className="asset-picker__toolbar">
                <button
                  className={`asset-picker__toggle${uploadsOnly ? " is-active" : ""}`}
                  data-uploads-toggle
                  onClick={() => setUploadsOnly((value) => !value)}
                  type="button"
                >
                  {uploadsOnly ? "Show all assets" : `Show unprotected only (${editableCount})`}
                </button>
                <p className="asset-picker__hint">
                  {visible.length
                    ? "Images used by the website are protected. Unused files can be protected for future reuse or deleted."
                    : "Protected Asset means the file is used by the website and cannot be removed."}
                </p>
              </div>
              {visible.length === 0 ? (
                <p className="asset-picker__status">
                  No {uploadsOnly ? "unprotected " : ""}
                  {pickerType}s found.
                </p>
              ) : (
                <div className="asset-picker__grid">
                  {visible.map((item) => (
                    <div className="asset-picker__item" key={item.path}>
                      <button className="asset-picker__select" onClick={() => onSelect(item.path)} type="button">
                        <span className="asset-picker__preview">
                          {pickerType === "video" ? (
                            <video muted preload="metadata" src={item.path} />
                          ) : (
                            <img src={item.path} alt="" />
                          )}
                        </span>
                        <span className="asset-picker__name">{item.name}</span>
                        <span className="asset-picker__path">{item.path}</span>
                      </button>
                      <ProtectionActions busy={busy} item={item} onDelete={remove} onProtect={protect} />
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
