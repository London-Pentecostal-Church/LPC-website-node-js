import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSiteData } from "../../hooks/useSiteData.js";

const DEFAULT_FRAME = { fit: "cover", x: "50", y: "0", offsetY: "0" };

/** Crop/alignment editor for one image, applied wherever that image appears. */
export default function ImageFramingDialog({ path, onClose }) {
  const { imageFraming, saveImageFraming } = useSiteData();
  const dialogRef = useRef(null);
  const [frame, setFrame] = useState(() => ({ ...DEFAULT_FRAME, ...(imageFraming[path] || {}) }));
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!dialogRef.current.open) dialogRef.current.showModal();
  }, []);

  const set = (field) => (event) => setFrame((current) => ({ ...current, [field]: event.currentTarget.value }));
  const offset = Number(frame.offsetY);
  const previewStyle = { objectFit: frame.fit, objectPosition: `${frame.x}% calc(${frame.y}% + ${frame.offsetY}px)` };

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await saveImageFraming(path, frame);
      dialogRef.current.close();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  return createPortal(
    <dialog className="image-framing-dialog" onClose={onClose} ref={dialogRef}>
      <form className="admin-form" onSubmit={submit}>
        <h2>Image framing</h2>
        <p>
          Applies wherever this image is used. Choose “Show full image” to avoid cropping. Preview shapes show how the
          same image fits different cards.
        </p>
        <div className="image-framing-previews">
          <figure>
            <img alt="Card preview" data-frame-preview src={path} style={previewStyle} />
            <figcaption>Wide card</figcaption>
          </figure>
          <figure>
            <img alt="Portrait preview" data-frame-preview src={path} style={previewStyle} />
            <figcaption>Portrait</figcaption>
          </figure>
        </div>
        <label>
          Image fit
          <select name="fit" onChange={set("fit")} value={frame.fit}>
            <option value="cover">Fill frame (may crop)</option>
            <option value="contain">Show full image</option>
          </select>
        </label>
        <label>
          Horizontal alignment
          <input max="100" min="0" name="x" onChange={set("x")} type="range" value={frame.x} />
          <span>{frame.x}% (left to right)</span>
        </label>
        <label>
          Vertical alignment
          <input max="100" min="0" name="y" onChange={set("y")} type="range" value={frame.y} />
          <span>{frame.y}% (top to bottom)</span>
        </label>
        <label>
          Move image up/down
          <input max="150" min="-150" name="offsetY" onChange={set("offsetY")} step="5" type="range" value={frame.offsetY} />
          <span>{offset === 0 ? "No shift" : `${Math.abs(offset)} px ${offset > 0 ? "down" : "up"}`}</span>
        </label>
        <div className="admin-form__actions">
          <button className="btn btn--outline" onClick={() => setFrame((current) => ({ ...current, y: "0" }))} type="button">
            Align top
          </button>
          <button
            className="btn btn--outline"
            onClick={() => setFrame((current) => ({ ...current, x: "50", y: "50", offsetY: "0" }))}
            type="button"
          >
            Centre
          </button>
          <button className="btn btn--gold" disabled={saving} type="submit">
            Save framing
          </button>
          <button className="btn btn--outline" onClick={() => dialogRef.current.close()} type="button">
            Cancel
          </button>
        </div>
        <p role="status">{message}</p>
      </form>
    </dialog>,
    document.body,
  );
}
