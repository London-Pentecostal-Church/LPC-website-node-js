import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { usePlanner } from "../../../hooks/usePlanner.js";

/**
 * Tabbed sections for a long editor. Every section stays mounted, so the form
 * submits all fields, and a section with an invalid field opens by itself.
 * `sections` is [key, label, content][].
 */
export function EditorSections({ label, sections }) {
  const [selected, setSelected] = useState(sections[0][0]);
  const ref = useRef(null);
  const reportedInvalid = useRef(false);
  const select = (key) => {
    setSelected(key);
    const body = ref.current?.closest(".vs-dialog-body");
    if (body) body.scrollTop = 0;
  };
  const onKeyDown = (event, index) => {
    const last = sections.length - 1;
    const next = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index === 0 ? last : index - 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    ref.current.querySelectorAll('[role="tab"]')[next].focus();
    select(sections[next][0]);
  };
  return (
    <>
      <div aria-label={label} className="vs-editor-tabs" ref={ref} role="tablist">
        {sections.map(([key, title], index) => (
          <button
            aria-controls={`vs-editor-panel-${key}`}
            aria-selected={selected === key}
            data-editor-section={key}
            id={`vs-editor-tab-${key}`}
            key={key}
            onClick={() => select(key)}
            onKeyDown={(event) => onKeyDown(event, index)}
            role="tab"
            tabIndex={selected === key ? 0 : -1}
            type="button"
          >
            {title}
          </button>
        ))}
      </div>
      {sections.map(([key, , content]) => (
        <section
          aria-labelledby={`vs-editor-tab-${key}`}
          data-dialog-section={key}
          hidden={selected !== key}
          id={`vs-editor-panel-${key}`}
          key={key}
          onInvalidCapture={() => {
            // The browser focuses the first invalid field, so show its section now.
            if (reportedInvalid.current) return;
            reportedInvalid.current = true;
            setTimeout(() => (reportedInvalid.current = false));
            flushSync(() => select(key));
          }}
          role="tabpanel"
        >
          {content}
        </section>
      ))}
    </>
  );
}

/**
 * Modal shell shared by every planner dialog: a form with a title, a Close
 * button, an error line (with a link to a clashing meeting when the server
 * reports one) and either Cancel + submit or a custom `footer`.
 *
 * `onSubmit(formData, form)` runs on submit; `onCancel` runs after Close,
 * Cancel or Escape (used to return to the meeting a dialog came from).
 */
export default function PlannerDialog({ title, submitLabel, onSubmit, onCancel, footer, className = "", children }) {
  const { actions, busy, dialogError } = usePlanner();
  const ref = useRef(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (element && !element.open) element.showModal();
    return () => {
      if (element?.open) element.close();
    };
  }, []);

  const cancel = () => {
    if (actions.isBusy()) return;
    actions.closeDialog();
    onCancel?.();
  };

  return (
    <dialog
      className={`vs-dialog ${className}`.trim()}
      onCancel={(event) => {
        event.preventDefault();
        cancel();
      }}
      ref={ref}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (!actions.isBusy()) onSubmit?.(new FormData(event.currentTarget), event.currentTarget);
        }}
      >
        <header>
          <h2>{title}</h2>
          <button aria-label="Close dialog" className="vs-btn" disabled={busy} onClick={cancel} type="button">
            Close
          </button>
        </header>
        <div className="vs-dialog-body">{children}</div>
        <p className="vs-error" data-dialog-error role="alert">
          {dialogError?.text}
          {dialogError?.conflictId && (
            <>
              {" "}
              <a
                href="#/volunteers"
                onClick={(event) => {
                  event.preventDefault();
                  actions.openClash(dialogError.conflictId);
                }}
              >
                Open conflicting meeting
              </a>
            </>
          )}
        </p>
        <footer>
          {typeof footer === "function"
            ? footer(cancel)
            : footer || (
                <>
                  <button className="vs-btn" disabled={busy} onClick={cancel} type="button">
                    Cancel
                  </button>
                  <button className="vs-btn" disabled={busy} type="submit">
                    {submitLabel}
                  </button>
                </>
              )}
        </footer>
      </form>
    </dialog>
  );
}
