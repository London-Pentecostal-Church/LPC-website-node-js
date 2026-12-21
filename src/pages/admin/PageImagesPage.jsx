import { useState } from "react";
import { Link } from "react-router";
import { PAGE_IMAGE_PAGES, PAGE_IMAGES } from "../../config/site.js";
import { useSiteData } from "../../hooks/useSiteData.js";
import AssetPickerInput from "../../components/admin/AssetPickerInput.jsx";
import Footer from "../../components/layout/Footer.jsx";

/** Current replacement for every editable page image, keyed "route|original". */
function initialSelections(pageImages) {
  const selections = {};
  for (const [route, images] of Object.entries(PAGE_IMAGES))
    for (const { src } of images) selections[`${route}|${src}`] = pageImages[route]?.[src] || src;
  return selections;
}

export default function PageImagesPage() {
  const { pageImages, heroLabel, savePageImages } = useSiteData();
  const [selections, setSelections] = useState(() => initialSelections(pageImages));
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setStatus("Saving page images...");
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
      <section className="section">
        <div className="container">
          <Link to="/lpcadmin">Back to admin</Link>
          <h1>Images within pages</h1>
          <p>
            Edit page images here. Hero images use the hero editor; pastors and branches use their own editors. Choose
            an image from the library, then save.
          </p>
          <form className="admin-form" id="page-images-form" onSubmit={submit}>
            {PAGE_IMAGE_PAGES.map((page) => {
              const route = `/${page}`;
              const images = PAGE_IMAGES[route] || [];
              return (
                <details className="branch-editor-card" key={page}>
                  <summary>
                    <strong>{heroLabel(page)}</strong>
                    <span className="branch-editor-chevron">⌄</span>
                  </summary>
                  <div className="branch-editor-fields">
                    <Link className="btn btn--outline" to={`/lpcadmin/hero/${page}`}>
                      Edit hero image / video
                    </Link>
                    {images.map(({ src, alt }) => {
                      const key = `${route}|${src}`;
                      return (
                        <div className="page-image-slot" data-original={src} data-page={route} key={key}>
                          <img src={selections[key]} alt={alt} />
                          <label>
                            {alt || "Page image"}
                            <AssetPickerInput
                              name="image"
                              onChange={(value) => setSelections((current) => ({ ...current, [key]: value }))}
                              value={selections[key]}
                            />
                          </label>
                        </div>
                      );
                    })}
                    {images.length === 0 && <p>No additional page images. Use the hero editor above.</p>}
                  </div>
                </details>
              );
            })}
            <button className="btn btn--gold" disabled={saving} type="submit">
              Save page images
            </button>
            <p id="page-images-status" role="status">
              {status}
            </p>
          </form>
        </div>
      </section>
      <Footer />
    </>
  );
}
