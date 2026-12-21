import { usePlanner } from "../../hooks/usePlanner.js";
import { roleLabel, twoDigitValues } from "../../lib/planner/format.js";

/** Planner button; disabled while a save is in progress. */
export function Btn({ children, onClick, secondary = false, disabled = false, type = "button", className = "", ...rest }) {
  const { busy } = usePlanner();
  return (
    <button
      className={`vs-btn ${secondary ? "vs-secondary" : ""} ${className}`.trim()}
      disabled={busy || disabled}
      onClick={onClick}
      type={type}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Field({ label, children }) {
  return (
    <label className="vs-field">
      {label}
      {children}
    </label>
  );
}

/** <option> list from values or [value, label] pairs, with an optional empty choice. */
export function Options({ values, empty }) {
  return (
    <>
      {empty !== undefined && <option value="">{empty}</option>}
      {values.map((entry) => {
        const [value, label] = Array.isArray(entry) ? entry : [entry, entry];
        return (
          <option key={value} value={value}>
            {label}
          </option>
        );
      })}
    </>
  );
}

const CHECK_LABELS = {
  skills: roleLabel,
  manage: (value) => (value === "ministry" ? "Pastoral admin" : "Choir & media admin"),
};

/** A group of checkbox chips submitted under one form name. */
export function Checks({ name, values, chosen = [], disabled = false, checked, onToggle }) {
  const label = CHECK_LABELS[name] || ((value) => value);
  return (
    <div className="vs-chips">
      {values.map((value) => (
        <label className="vs-chip" key={value}>
          <input
            {...(checked
              ? { checked: checked.includes(value), onChange: () => onToggle?.(value) }
              : { defaultChecked: chosen.includes(value) })}
            disabled={disabled}
            name={name}
            type="checkbox"
            value={value}
          />
          {label(value)}
        </label>
      ))}
    </div>
  );
}

/** 24-hour London time as two selects (no native clock popup). */
export function TimeField({ value = "" }) {
  const [hour, minute] = value.split(":");
  return (
    <fieldset className="vs-time-field">
      <legend>Time · London</legend>
      <div className="vs-time-selects">
        <label>
          Hour (24h)
          <select aria-label="Hour (24h)" defaultValue={hour} name="time-hour" required>
            <Options values={twoDigitValues(24)} />
          </select>
        </label>
        <label>
          Minute
          <select aria-label="Minute" defaultValue={minute} name="time-minute" required>
            <Options values={twoDigitValues(60)} />
          </select>
        </label>
      </div>
    </fieldset>
  );
}

export function Badge({ className = "", children }) {
  return <span className={`vs-badge ${className}`.trim()}>{children}</span>;
}

const ADMIN_EMAIL = "office@londonpentecostalchurch.org";

export function ContactAdmin({ children = "Contact the church administrator" }) {
  return <a href={`mailto:${ADMIN_EMAIL}`}>{children}</a>;
}
