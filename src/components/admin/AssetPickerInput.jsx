import { useState } from "react";
import AssetPickerDialog from "./AssetPickerDialog.jsx";

/**
 * Text field for a media path with a "Browse" button that opens the media
 * library. Controlled: pass `value` and `onChange(path)`.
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
  const label = buttonLabel || (type === "video" ? "Browse videos" : "Browse images");

  return (
    <div className="admin-asset-field">
      <input
        name={name}
        onChange={(event) => onChange(event.currentTarget.value)}
        placeholder={placeholder}
        type={inputType}
        value={value}
      />
      <button className="btn btn--outline admin-asset-field__button" onClick={() => setOpen(true)} type="button">
        {label}
      </button>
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
