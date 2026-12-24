import { useState } from "react";
import { Link } from "react-router";
import { useUnsavedGuard } from "../../hooks/useUnsavedGuard.js";
import { PAGE_IMAGE_PAGES, PAGE_IMAGES } from "../../config/site.js";
import { useSiteData } from "../../hooks/useSiteData.js";
import AssetPickerInput from "../../components/admin/AssetPickerInput.jsx";
import ModalDialog from "../../components/common/ModalDialog.jsx";

const imagesFor = (page) => PAGE_IMAGES[`/${page}`] || [];

/** Current replacement for every editable page image, keyed "route|original". */
function savedSelections(pageImages) {
  const selections = {};
  for (const [route, images] of Object.entries(PAGE_IMAGES))
    for (const { src } of images) selections[`${route}|${src}`] = pageImages[route]?.[src] || src;
  return selections;
}

function CompareDialog({ images, onClose }) {
  return (
    <ModalDialog className="admin-review-dialog" labelledBy="image-compare-title" onClose={onClose}>
      <header>
        <h2 id="image-compare-title">Compare page images</h2>
        <button className="btn btn--outline" data-autofocus="" onClick={onClose} type="button">
          Close
        </button>
      </header>
      <div className="admin-review-grid">
        {images.map(([label, src]) => (
          <figure key={label}>
            <figcaption>{label}</figcaption>
            <img alt={label} src={src} />
          </figure>
        ))}
      </div>
    </ModalDialog>
  );
}

export default function PageImagesPage() {
  const { pageImages, homeHero, getHero, heroLabel, savePageImages } = useSiteData();
  const saved = savedSelections(pageImages);
  const [selections, setSelections] = useState(saved);
  const [active, setActive] = useState(() => PAGE_IMAGE_PAGES.find((page) => imagesFor(page).length));
  const [comparing, setComparing] = useState(null);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const choose = (key, value) => setSelections((current) => ({ ...current, [key]: value }));
  const changed = Object.keys(saved).some((key) => selections[key].trim() !== saved[key]);

  useUnsavedGuard(changed);

  function moveTab(event, index) {
    const last = PAGE_IMAGE_PAGES.length - 1;
    const next = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowDown: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowUp: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(PAGE_IMAGE_PAGES[next]);
    document.getElementById(`image-tab-${PAGE_IMAGE_PAGES[next]}`).focus();
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setStatus("Saving page images…");
    try {
      await savePageImages(
        Object.entries(selections).map(([key, image]) => {
          const [page, original] = key.split("|");
          return { page, original, image };
        }),
      );
      setStatus("Page images saved.");
    } catch (error) {
      setStatus(error.message || "Could not save page images.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <section className="section page-image-studio">
        <div className="container">
          <header>
            <p className="section-label">Website editing</p>
            <h1>Photos within pages</h1>
            <p>Choose a page, then change its photos. Save once when you have finished.</p>
          </header>
          <form className="admin-form" id="page-images-form" onSubmit={submit}>
            <div className="page-image-desk">
              <div aria-label="Choose a page to edit" className="page-image-tabs" role="tablist">
                {PAGE_IMAGE_PAGES.map((page, index) => {
                  const images = imagesFor(page);
                  const preview = images.length
                    ? selections[`/${page}|${images[0].src}`]
                    : page === "home" ? homeHero.poster : getHero(page).desktopImage;
                  return (
                    <button
                      aria-controls={`image-panel-${page}`}
                      aria-selected={page === active}
                      id={`image-tab-${page}`}
                      key={page}
                      onClick={() => setActive(page)}
                      onKeyDown={(event) => moveTab(event, index)}
                      role="tab"
                      tabIndex={page === active ? 0 : -1}
                      type="button"
                    >
                      <span className="page-image-tab-photo">
                        {preview ? <img alt="" loading="lazy" src={preview} /> : <span aria-hidden="true">▧</span>}
                      </span>
                      <span>
                        <strong>{heroLabel(page)}</strong>
                        <small>{images.length ? `${images.length} ${images.length === 1 ? "image" : "images"}` : "Banner only"}</small>
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="page-image-panels">
                {PAGE_IMAGE_PAGES.map((page) => (
                  <section aria-labelledby={`image-tab-${page}`} hidden={page !== active} id={`image-panel-${page}`} key={page} role="tabpanel">
                    <div className="page-image-panel-heading">
                      <div>
                        <h2>{heroLabel(page)}</h2>
                        <p>Images within this page</p>
                      </div>
                      <Link to={`/lpcadmin/hero/${page}`}>Change this page’s banner</Link>
                    </div>
                    <div className="page-image-slot-grid">
                      {imagesFor(page).map(({ src, alt }) => {
                        const key = `/${page}|${src}`;
                        return (
                          <div className="page-image-slot" data-original={src} data-page={`/${page}`} key={key}>
                            <div className="page-image-preview">
                              <img alt={alt} loading="lazy" src={selections[key]} />
                            </div>
                            <div aria-label={alt || "Page photo"} className="admin-choice-group" role="group">
                              <strong>{alt || "Page photo"}</strong>
                              <AssetPickerInput name="image" onChange={(value) => choose(key, value)} value={selections[key]} />
                            </div>
                            <div className="image-draft-tools">
                              <button
                                className="btn btn--outline"
                                onClick={() =>
                                  setComparing([
                                    ["Saved image", saved[key]],
                                    ["Draft image", selections[key]],
                                    ["Original website image", src],
                                  ])
                                }
                                type="button"
                              >
                                Compare
                              </button>
                              <button
                                className="btn btn--outline"
                                disabled={selections[key] === saved[key]}
                                onClick={() => choose(key, saved[key])}
                                type="button"
                              >
                                Undo
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {!imagesFor(page).length && (
                      <div className="page-image-empty">
                        <span aria-hidden="true">▧</span>
                        <h3>This page has no additional images.</h3>
                        <p>Change its banner instead.</p>
                      </div>
                    )}
                  </section>
                ))}
              </div>
            </div>
            <div className="page-image-savebar">
              <span role="status">{changed ? "Unpublished changes" : "All changes saved"}</span>
              <button className="btn btn--gold" disabled={saving} type="submit">
                Save page images
              </button>
            </div>
            <p id="page-images-status" role="status">
              {status}
            </p>
          </form>
        </div>
      </section>
      {comparing && <CompareDialog images={comparing} onClose={() => setComparing(null)} />}
    </>
  );
}
