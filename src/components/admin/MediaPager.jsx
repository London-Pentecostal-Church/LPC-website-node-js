import { useRef } from "react";

/** Previous and next buttons for a `pageWindow()` result. */
export default function MediaPager({ page, total, onChange }) {
  const status = useRef(null);
  const step = (by) => {
    onChange(page.index + by);
    status.current.focus();
  };
  return (
    <div className="media-pagination">
      <button className="btn btn--outline" disabled={page.index === 0} onClick={() => step(-1)} type="button">
        ← Previous
      </button>
      <span ref={status} tabIndex={-1}>
        {page.start + 1}–{page.start + page.items.length} of {total}
      </span>
      <button className="btn btn--outline" disabled={page.index === page.pages - 1} onClick={() => step(1)} type="button">
        Next →
      </button>
    </div>
  );
}
