import { useState } from "react";
import AssetPickerDialog from "./AssetPickerDialog.jsx";

const fileName = (path) => {
  const name = String(path).split(/[?#]/)[0].split("/").pop();
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
};

/**
 * Chooses a photo or video from the media library. Shows the chosen file with
 * buttons to change or clear it; the web address field is tucked away for the
 * rare file kept elsewhere. Controlled: pass `value` and `onChange(path)`.
 */
export default function AssetPickerInput({
  name,
  value,
  onChange,
  placeholder = "",
  type = "image",
  inputType = "text",
  buttonLabel,
}) {
  const [open, setOpen] = useState(false);
  const noun = type === "video" ? "video" : "photo";
  const simple = inputType === "hidden";

  return (
    <div className="admin-asset-field admin-asset-choice">
      {!simple && (
        <div className="admin-asset-choice__file">
          {value && type === "image" ? <img alt="" src={value} /> : <span aria-hidden="true">{value ? "▶" : "＋"}</span>}
          <p>{value ? fileName(value) : `No ${noun} chosen`}</p>
        </div>
      )}
      <div className="admin-asset-choice__actions">
        <button className="btn btn--outline admin-asset-field__button" onClick={() => setOpen(true)} type="button">
          {buttonLabel || (value ? `Change ${noun}` : `Choose ${noun}`)}
        </button>
        {!simple && value && (
          <button className="admin-asset-choice__clear" onClick={() => onChange("")} type="button">
            Clear
          </button>
        )}
      </div>
      {simple ? (
        <input name={name} readOnly type="hidden" value={value} />
      ) : (
        <details className="admin-asset-choice__address">
          <summary>Use a web address instead</summary>
          <input
            aria-label={`Web address of the ${noun}`}
            name={name}
            onChange={(event) => onChange(event.currentTarget.value)}
            placeholder={placeholder}
            type={inputType}
            value={value}
          />
        </details>
      )}
      {open && (
        <AssetPickerDialog
          currentValue={value}
          onClose={() => setOpen(false)}
          onSelect={(path, { keepOpen = false } = {}) => {
            onChange(path);
            if (!keepOpen) setOpen(false);
          }}
          type={type}
        />
      )}
    </div>
  );
}
