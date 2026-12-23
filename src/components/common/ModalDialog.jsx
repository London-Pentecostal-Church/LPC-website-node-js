import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

/**
 * Modal dialog that opens when rendered. It holds the page still behind it,
 * closes on Escape or a click outside, and returns focus to where it was. Focus
 * starts on the element marked `data-autofocus`.
 */
export default function ModalDialog({ children, className, labelledBy, onClose, ...props }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector("[data-autofocus]")?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      if (opener?.isConnected && opener.getClientRects().length) opener.focus();
    };
  }, []);

  return createPortal(
    <dialog
      {...props}
      aria-labelledby={labelledBy}
      className={className}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === ref.current && onClose()}
      ref={ref}
    >
      {children}
    </dialog>,
    document.body,
  );
}
