import { useState } from "react";
import { Link } from "react-router";
import { useMediaLibrary } from "../../hooks/useMediaLibrary.js";
import { filterMedia, pageWindow } from "../../lib/admin.js";
import ImageFramingDialog from "../../components/admin/ImageFramingDialog.jsx";
import MediaInspector from "../../components/admin/MediaInspector.jsx";
import MediaPager from "../../components/admin/MediaPager.jsx";
import Footer from "../../components/layout/Footer.jsx";

/** Browse, preview, upload, protect, delete and frame website media. */
export default function AssetLibraryPage() {
  const [type, setType] = useState("image");
  const library = useMediaLibrary(type);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [pageIndex, setPageIndex] = useState(0);
  const [inspecting, setInspecting] = useState(null);
  const [framingPath, setFramingPath] = useState("");
  const [message, setMessage] = useState("");
  const matching = filterMedia(library.files, query, filter);
  const page = pageWindow(matching, pageIndex);
  const change = (set) => (event) => {
    set(event.target.value);
    setPageIndex(0);
    setMessage("");
  };

  async function upload(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setMessage("");
    const path = await library.upload(file);
    input.value = "";
    setPageIndex(0);
    if (path) setMessage(`${file.name} uploaded.`);
  }

  async function remove(path) {
    setMessage("");
    if (await library.remove(path)) setMessage("File deleted.");
  }

  return (
    <>
      <section className="section media-library">
        <div className="container">
          <header>
            <h1>Media library</h1>
            <p>Upload photos and videos, see where each is used, and delete ones you no longer need.</p>
          </header>
          <div id="asset-manager">
            <div className="media-library-toolbar">
              <label>
                Search files
                <input id="asset-search" onChange={change(setQuery)} placeholder="Search by file name" type="search" value={query} />
              </label>
              <label>
                Media type
                <select onChange={change(setType)} value={type}>
                  <option value="image">Images</option>
                  <option value="video">Videos</option>
                </select>
              </label>
              <label>
                Show
                <select id="asset-filter" onChange={change(setFilter)} value={filter}>
                  <option value="all">All files</option>
                  <option value="unused">Unused files</option>
                  <option value="upload">Uploaded files</option>
                </select>
              </label>
              <label className="btn btn--gold">
                {library.busy && library.loaded ? "Working…" : "Upload file"}
                <input
                  accept={type === "video" ? ".mp4,.webm,.mov,.m4v" : ".jpg,.jpeg,.png,.webp"}
                  data-asset-upload=""
                  disabled={library.busy}
                  hidden
                  onChange={upload}
                  type="file"
                />
              </label>
              <button className="btn btn--outline" disabled={library.busy} id="asset-refresh" onClick={library.refresh} type="button">
                Refresh
              </button>
            </div>
            <p id="asset-summary" role="status">
              {library.loaded &&
                `${matching.length} of ${library.files.length} ${type}${library.files.length === 1 ? "" : "s"} · ${library.files.filter((file) => file.deletable).length} unused`}
              {message && ` · ${message}`}
            </p>
            {library.error && <p role="alert">{library.error}</p>}
            <div aria-live="polite" className="asset-picker__content">
              {!library.loaded && !library.error && <p>Loading library…</p>}
              {library.loaded && !matching.length && <p className="media-empty">No matching files. Try another name or filter.</p>}
              {matching.length > 0 && (
                <>
                  <div className="media-gallery">
                    {page.items.map((asset) => (
                      <button aria-label={`Inspect ${asset.name}`} className="media-tile" key={asset.path} onClick={() => setInspecting(asset)} type="button">
                        <span className="media-tile-photo">
                          {type === "video" ? (
                            <>
                              <video muted preload="metadata" src={asset.path} />
                              <span aria-hidden="true" className="media-video-mark">
                                ▶
                              </span>
                            </>
                          ) : (
                            <img alt="" loading="lazy" src={asset.path} />
                          )}
                        </span>
                        <strong>{asset.name}</strong>
                        <small>{asset.source === "upload" ? "Uploaded" : `Website ${type}`}</small>
                      </button>
                    ))}
                  </div>
                  <MediaPager onChange={setPageIndex} page={page} total={matching.length} />
                </>
              )}
            </div>
          </div>
        </div>
      </section>
      {inspecting && (
        <MediaInspector
          asset={inspecting}
          onClose={() => setInspecting(null)}
          onDelete={remove}
          onFrame={setFramingPath}
          onProtect={library.protect}
          type={type}
        />
      )}
      {framingPath && <ImageFramingDialog onClose={() => setFramingPath("")} path={framingPath} />}
      <Footer />
    </>
  );
}
