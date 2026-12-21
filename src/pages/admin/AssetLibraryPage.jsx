import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { deleteAsset as deleteAssetFile, fetchAssets, setAssetProtection, uploadAsset } from "../../services/api.js";
import ImageFramingDialog from "../../components/admin/ImageFramingDialog.jsx";
import Footer from "../../components/layout/Footer.jsx";

function formatAssetSize(bytes) {
  return bytes >= 1048576
    ? `${(bytes / 1048576).toFixed(1)} MB`
    : `${Math.ceil((bytes || 0) / 1024)} KB`;
}

/** Browse, upload, protect, delete and frame website images. */
function AssetManager() {
  const [framingPath, setFramingPath] = useState("");
  const [library, setLibrary] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [busyAsset, setBusyAsset] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setLibrary(await fetchAssets());
    } catch (loadError) {
      setError(loadError.message || "Could not load images.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const all = library?.images || [];
  const matching = all.filter(
    (asset) =>
      asset.name.toLowerCase().includes(search.toLowerCase()) &&
      (filter !== "unused" || asset.deletable) &&
      (filter !== "upload" || asset.source === "upload"),
  );
  const totalSize = all.reduce((sum, asset) => sum + (asset.size || 0), 0);
  const unusedCount = all.filter((asset) => asset.deletable).length;

  async function updateProtection(path, protectedValue) {
    setBusyAsset(path);
    setMessage("");
    setError("");
    try {
      await setAssetProtection(path, protectedValue);
      await refresh();
    } catch (actionError) {
      setError(actionError.message || "Protection update failed.");
    } finally {
      setBusyAsset("");
    }
  }

  async function deleteAsset(path) {
    if (!window.confirm("Delete this media file? This cannot be undone."))
      return;
    setBusyAsset(path);
    setMessage("");
    setError("");
    try {
      await deleteAssetFile(path);
      await refresh();
      setMessage("Image deleted.");
    } catch (actionError) {
      setError(actionError.message || "Delete failed.");
    } finally {
      setBusyAsset("");
    }
  }

  async function uploadImage(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setUploading(true);
    setMessage("");
    setError("");
    try {
      await uploadAsset(file, "image");
      await refresh();
      setMessage(`${file.name} uploaded.`);
    } catch (uploadError) {
      setError(uploadError.message || "Upload failed.");
    } finally {
      input.value = "";
      setUploading(false);
    }
  }

  return (
    <section className="section">
      <div className="container">
        <Link to="/lpcadmin">Back to admin</Link>
        <h1 className="section-title">Asset Library</h1>
        <p>
          Uploaded files are permanently deleted to free storage. Original
          website files can be removed from the library; their packaged copies
          remain until a future site rebuild. Deleting a file may affect older
          backups.
        </p>
        <div className="asset-picker__toolbar">
          <label>
            Search images
            <input
              id="asset-search"
              onChange={(event) => setSearch(event.currentTarget.value)}
              placeholder="File name"
              type="search"
              value={search}
            />
          </label>
          <label>
            Show
            <select
              id="asset-filter"
              onChange={(event) => setFilter(event.currentTarget.value)}
              value={filter}
            >
              <option value="all">All images</option>
              <option value="unused">Unused images</option>
              <option value="upload">Uploaded images</option>
            </select>
          </label>
          <label className="btn btn--gold">
            {uploading ? "Uploading..." : "Upload image"}
            <input
              accept=".jpg,.jpeg,.png,.webp"
              data-asset-upload
              disabled={uploading}
              hidden
              onChange={uploadImage}
              type="file"
            />
          </label>
          <button
            className="btn btn--outline"
            disabled={loading}
            id="asset-refresh"
            onClick={() => void refresh()}
            type="button"
          >
            Refresh
          </button>
        </div>
        <p id="asset-summary" role="status">
          {library &&
            `${all.length} images · ${formatAssetSize(totalSize)} · ${unusedCount} unused`}
        </p>
        {message && <p role="status">{message}</p>}
        {error && <p className="asset-picker__status" role="alert">{error}</p>}
        <div className="asset-picker__content" aria-live="polite">
          {loading && <p className="asset-picker__status">Loading images...</p>}
          {!loading && !error && matching.length === 0 && (
            <p>No matching images.</p>
          )}
          {!loading && !error && matching.length > 0 && (
            <div className="asset-picker__grid">
              {matching.map((asset) => (
                <div className="asset-picker__item" key={asset.path}>
                  <span className="asset-picker__preview">
                    <img
                      loading="eager"
                      referrerPolicy="strict-origin-when-cross-origin"
                      src={asset.path}
                      alt=""
                    />
                  </span>
                  <strong className="asset-picker__name">{asset.name}</strong>
                  <p>
                    {formatAssetSize(asset.size)} ·{" "}
                    {asset.source === "upload"
                      ? "Uploaded"
                      : "Original website file"}
                  </p>
                  {asset.protection === "protected" ? (
                    <span className="asset-picker__protected">
                      Protected Asset
                    </span>
                  ) : asset.protection === "user-protected" ? (
                    <>
                      <span className="asset-picker__protected">
                        User protected
                      </span>
                      <button
                        className="asset-picker__delete"
                        disabled={busyAsset === asset.path}
                        onClick={() =>
                          void updateProtection(asset.path, false)
                        }
                        type="button"
                      >
                        Unprotect
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="asset-picker__delete"
                        disabled={busyAsset === asset.path}
                        onClick={() =>
                          void updateProtection(asset.path, true)
                        }
                        type="button"
                      >
                        Protect
                      </button>
                      <button
                        className="asset-picker__delete"
                        disabled={busyAsset === asset.path}
                        onClick={() => void deleteAsset(asset.path)}
                        type="button"
                      >
                        Delete
                      </button>
                    </>
                  )}
                  <button
                    className="btn btn--outline"
                    onClick={() =>
                      setFramingPath(asset.path)
                    }
                    type="button"
                  >
                    Edit framing
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {framingPath && <ImageFramingDialog onClose={() => setFramingPath("")} path={framingPath} />}
    </section>
  );
}

export default function AssetLibraryPage() {
  return (
    <>
      <AssetManager />
      <Footer />
    </>
  );
}
