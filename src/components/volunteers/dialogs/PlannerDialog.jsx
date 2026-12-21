import { useLayoutEffect, useRef } from "react";
import { usePlanner } from "../../../hooks/usePlanner.js";

/**
 * Modal shell shared by every planner dialog: a form with a title, a Close
 * button, an error line (with a link to a clashing meeting when the server
 * reports one) and either Cancel + submit or a custom `footer`.
 *
 * `onSubmit(formData, form)` runs on submit; `onCancel` runs after Close,
 * Cancel or Escape (used to return to the meeting a dialog came from).
 */
export default function PlannerDialog({ title, submitLabel, onSubmit, onCancel, footer, children }) {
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
      className="vs-dialog"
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
