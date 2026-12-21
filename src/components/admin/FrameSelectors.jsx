import { FIT_OPTIONS } from "../../lib/heroes.js";

/** Nine-step radio scale used for focus and size. `value` is 1–9. */
function NineStepScale({ name, value, onChange, ariaLabel }) {
  return (
    <div className="admin-focus-scale" role="radiogroup" aria-label={ariaLabel}>
      {Array.from({ length: 9 }, (_, index) => {
        const number = index + 1;
        return (
          <label className="admin-focus-scale__option" key={number}>
            <input
              checked={number === Number(value)}
              name={name}
              onChange={() => onChange(number)}
              type="radio"
              value={number}
            />
            <span>{number}</span>
          </label>
        );
      })}
    </div>
  );
}

export function FocusSelector({ name, value, onChange }) {
  return (
    <>
      <NineStepScale ariaLabel={`${name} focus`} name={name} onChange={onChange} value={value} />
      <span>
        Use 1 when the important part is near the top, 5 for centre framing, and 9 when the important part is near the
        bottom.
      </span>
    </>
  );
}

export function ScaleSelector({ name, value, onChange }) {
  return (
    <>
      <NineStepScale ariaLabel={`${name} size`} name={name} onChange={onChange} value={value} />
      <span>Use 1 to shrink and show more, 5 for normal size, and 9 to zoom in and crop more.</span>
    </>
  );
}

export function FitSelector({ name, value, onChange }) {
  return (
    <>
      <select className="admin-fit-select" name={name} onChange={(event) => onChange(event.currentTarget.value)} value={value}>
        {FIT_OPTIONS.map(([option, label]) => (
          <option key={option} value={option}>
            {label}
          </option>
        ))}
      </select>
      <span>
        Use Fit whole image when the design is being cut off. Stretch fills the frame but can distort proportions.
      </span>
    </>
  );
}
