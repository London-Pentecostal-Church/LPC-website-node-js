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
      <label>
        Hero video URL
        <AssetPickerInput
          name="video"
          onChange={set("video")}
          placeholder={`./assets/videos/${heroKey}-hero.mp4`}
          type="video"
          value={values.video}
        />
        <span>Optional. Use a local site path or direct online .mp4/.webm URL.</span>
      </label>
      <label>
        Desktop image URL
        <AssetPickerInput name="desktopImage" onChange={set("desktopImage")} value={values.desktopImage} />
        <span>Used as the image hero, or as the video poster/fallback when a video URL is set.</span>
      </label>
      <label>
        Mobile image URL
        <AssetPickerInput
          name="mobileImage"
          onChange={set("mobileImage")}
          placeholder="Leave blank to reuse desktop image"
          value={values.mobileImage}
        />
        <span>Used only when no video URL is set.</span>
      </label>
      <div className="admin-hero-card__grid">
        <label>
          Desktop focus
          <FocusSelector name="desktopFocal" onChange={set("desktopFocal")} value={values.desktopFocal} />
        </label>
        <label>
          Mobile focus
          <FocusSelector name="mobileFocal" onChange={set("mobileFocal")} value={values.mobileFocal} />
        </label>
      </div>
      <div className="admin-hero-card__grid">
        <label>
          Desktop size
          <ScaleSelector name="desktopScale" onChange={set("desktopScale")} value={values.desktopScale} />
        </label>
        <label>
          Mobile size
          <ScaleSelector name="mobileScale" onChange={set("mobileScale")} value={values.mobileScale} />
        </label>
      </div>
      <div className="admin-hero-card__grid">
        <label>
          Desktop frame fit
          <FitSelector name="desktopFit" onChange={set("desktopFit")} value={values.desktopFit} />
        </label>
        <label>
          Mobile frame fit
          <FitSelector name="mobileFit" onChange={set("mobileFit")} value={values.mobileFit} />
        </label>
      </div>
    </>
  );
}
