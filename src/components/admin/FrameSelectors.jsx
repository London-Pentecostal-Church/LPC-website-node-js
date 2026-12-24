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
      <span className="admin-scale-ends"><span>1 = top</span><span>5 = middle</span><span>9 = bottom</span></span>
    </>
  );
}

export function ScaleSelector({ name, value, onChange }) {
  return (
    <>
      <NineStepScale ariaLabel={`${name} size`} name={name} onChange={onChange} value={value} />
      <span className="admin-scale-ends"><span>1 = smaller</span><span>5 = normal</span><span>9 = bigger</span></span>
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
      <span>If the edges are being cut off, choose “Fit whole image”.</span>
    </>
  );
}
