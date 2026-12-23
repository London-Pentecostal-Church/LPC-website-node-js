import { useState } from "react";
import { useMediaLibrary } from "../../hooks/useMediaLibrary.js";
import { filterMedia, pageWindow } from "../../lib/admin.js";
import ModalDialog from "../common/ModalDialog.jsx";
import AssetProtection from "./AssetProtection.jsx";
import MediaPager from "./MediaPager.jsx";

/**
 * Modal media library for choosing, uploading, protecting or deleting an
 * image or video. Calls `onSelect(path)` with the chosen file.
 */
export default function AssetPickerDialog({ type: requestedType, currentValue, onSelect, onClose }) {
  const type = requestedType === "video" ? "video" : "image";
  const library = useMediaLibrary(type);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [pageIndex, setPageIndex] = useState(0);
  const matching = filterMedia(library.files, query, filter);
  const page = pageWindow(matching, pageIndex);

  async function upload(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const path = await library.upload(file);
    input.value = "";
    if (path) onSelect(path);
  }

  async function remove(path) {
    if ((await library.remove(path)) && currentValue === path) onSelect("", { keepOpen: true });
  }

  return (
    <ModalDialog aria-label={`Select ${type}`} className="asset-picker asset-picker--modal" onClose={onClose}>
      <div className="asset-picker__dialog">
        <div className="asset-picker__header">
          <div>
            <strong>Choose your {type}</strong>
            <span>Search your library or upload a new file.</span>
          </div>
          <div className="asset-picker__actions">
            <label className="asset-picker__upload">
              {library.busy && library.loaded ? "Working…" : `Upload ${type}`}
              <input
                accept={type === "video" ? ".mp4,.webm,.mov,.m4v,video/*" : ".jpg,.jpeg,.png,.webp,.svg,image/*"}
                data-asset-upload=""
                disabled={library.busy}
                onChange={upload}
                type="file"
              />
            </label>
            <button className="asset-picker__refresh" onClick={library.refresh} type="button">
              Refresh
            </button>
            <button className="asset-picker__close" onClick={onClose} type="button">
              Close
            </button>
          </div>
        </div>
        <div className="asset-picker__filters">
          <label>
            Find a file
            <input
              data-autofocus=""
              onChange={(event) => {
                setQuery(event.target.value);
                setPageIndex(0);
              }}
              // Enter must not submit the form this dialog belongs to.
              onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
              placeholder="Search by file name"
              type="search"
              value={query}
            />
          </label>
          <label>
            Show
            <select
              onChange={(event) => {
                setFilter(event.target.value);
                setPageIndex(0);
              }}
              value={filter}
            >
              <option value="all">All files</option>
              <option value="upload">Uploaded files</option>
              <option value="unprotected">Unprotected files</option>
            </select>
          </label>
        </div>
        <div aria-live="polite" className="asset-picker__content">
          {library.error && <p className="asset-picker__status">{library.error}</p>}
          {!library.loaded && !library.error && <p>Loading library…</p>}
          {library.loaded && (
            <>
              <p className="asset-picker__status">
                {matching.length} matching {type}
                {matching.length === 1 ? "" : "s"} · {library.files.length} in your library
              </p>
              {!matching.length && <p>No matching files. Try another name or filter.</p>}
              <div className="asset-picker__grid">
                {page.items.map((asset) => (
                  <div className="asset-picker__item" key={asset.path}>
                    <button
                      className={`asset-picker__select${currentValue === asset.path ? " is-selected" : ""}`}
                      onClick={() => onSelect(asset.path)}
                      type="button"
                    >
                      <span className="asset-picker__preview">
                        {type === "video" ? <video muted preload="metadata" src={asset.path} /> : <img alt="" loading="lazy" src={asset.path} />}
                      </span>
                      <span className="asset-picker__name">{asset.name}</span>
                    </button>
                    <details className="asset-picker-file-options">
                      <summary>File options</summary>
                      <AssetProtection asset={asset} busy={library.busy} onDelete={remove} onProtect={library.protect} />
                    </details>
                  </div>
                ))}
              </div>
              {matching.length > 0 && <MediaPager onChange={setPageIndex} page={page} total={matching.length} />}
            </>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
