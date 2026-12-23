import AssetPickerInput from "./AssetPickerInput.jsx";
import { FitSelector, FocusSelector, ScaleSelector } from "./FrameSelectors.jsx";

/**
 * Fields shared by page and branch hero editors. `values` holds form values
 * (focus and size as 1–9); `onChange(field, value)` updates one of them.
 */
export default function HeroFrameFields({ heroKey, values, onChange }) {
  const set = (field) => (value) => onChange(field, value);
  return (
    <>
      <div aria-label="Photo" className="admin-choice-group" role="group">
        <strong>Photo</strong>
        <AssetPickerInput name="desktopImage" onChange={set("desktopImage")} value={values.desktopImage} />
        <span>Shown on computers, and on phones unless you choose one below.</span>
      </div>
      <div aria-label="Different photo for phones" className="admin-choice-group" role="group">
        <strong>Different photo for phones</strong>
        <AssetPickerInput name="mobileImage" onChange={set("mobileImage")} value={values.mobileImage} />
        <span>Optional. A tall photo works best.</span>
      </div>
      <div aria-label="Video" className="admin-choice-group" role="group">
        <strong>Video</strong>
        <AssetPickerInput name="video" onChange={set("video")} placeholder={`./assets/videos/${heroKey}-hero.mp4`} type="video" value={values.video} />
        <span>Optional. Plays instead of the photo; the photo shows while it loads.</span>
      </div>
      <details className="banner-crop">
        <summary>Adjust how it is cropped</summary>
        <div className="admin-hero-card__grid">
          <label>
            Computer: part to keep in view
            <FocusSelector name="desktopFocal" onChange={set("desktopFocal")} value={values.desktopFocal} />
          </label>
          <label>
            Phone: part to keep in view
            <FocusSelector name="mobileFocal" onChange={set("mobileFocal")} value={values.mobileFocal} />
          </label>
        </div>
        <div className="admin-hero-card__grid">
          <label>
            Computer: zoom
            <ScaleSelector name="desktopScale" onChange={set("desktopScale")} value={values.desktopScale} />
          </label>
          <label>
            Phone: zoom
            <ScaleSelector name="mobileScale" onChange={set("mobileScale")} value={values.mobileScale} />
          </label>
        </div>
        <div className="admin-hero-card__grid">
          <label>
            Computer: fit
            <FitSelector name="desktopFit" onChange={set("desktopFit")} value={values.desktopFit} />
          </label>
          <label>
            Phone: fit
            <FitSelector name="mobileFit" onChange={set("mobileFit")} value={values.mobileFit} />
          </label>
        </div>
      </details>
    </>
  );
}
