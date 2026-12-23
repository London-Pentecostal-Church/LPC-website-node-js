import { Link } from "react-router";
import { useSiteData } from "../../hooks/useSiteData.js";
import { formatFileSize, savedMediaReferences } from "../../lib/admin.js";
import ModalDialog from "../common/ModalDialog.jsx";
import AssetProtection from "./AssetProtection.jsx";

/** One media file up close: where it is used, its framing and its protection. */
export default function MediaInspector({ asset, type, onClose, onFrame, onProtect, onDelete }) {
  const references = savedMediaReferences(asset.path, useSiteData());
  const closeThen = (action) => (...args) => {
    onClose();
    void action(...args);
  };
  return (
    <ModalDialog className="media-inspector" labelledBy="media-inspector-title" onClose={onClose}>
      <div className="media-inspector-heading">
        <h2 id="media-inspector-title">{asset.name}</h2>
        <button className="btn btn--outline" data-autofocus="" onClick={onClose} type="button">
          Close
        </button>
      </div>
      {type === "video" ? (
        <video aria-label={asset.name} className="media-inspector-image" controls playsInline preload="metadata" src={asset.path} />
      ) : (
        <img alt={asset.name} className="media-inspector-image" src={asset.path} />
      )}
      <div className="media-inspector-details">
        <p>
          {asset.source === "upload" ? "Uploaded file" : "Original website file"} ·{" "}
          {asset.size ? formatFileSize(asset.size) : "Size unavailable"}
        </p>
        <p className="media-inspector-path">{asset.path}</p>
        {type !== "video" && (
          <button className="btn btn--gold" onClick={closeThen(() => onFrame(asset.path))} type="button">
            Edit framing
          </button>
        )}
        <section className="media-usage">
          <h3>Where this media appears</h3>
          {references.length ? (
            <ul>
              {references.map(({ label, to }) => (
                <li key={`${label}${to}`}>
                  <Link onClick={onClose} to={to}>
                    {label} ↗
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>No references found in saved settings.</p>
          )}
          <small>Saved settings only. A page may also use this file directly; that is checked before anything is removed.</small>
        </section>
        <details>
          <summary>Protection &amp; removal</summary>
          <p>
            Deleting an uploaded file is permanent and may affect pages or backups. Packaged originals remain until a site
            rebuild.
          </p>
          <div>
            <AssetProtection asset={asset} onDelete={closeThen(onDelete)} onProtect={closeThen(onProtect)} />
          </div>
        </details>
      </div>
    </ModalDialog>
  );
}
