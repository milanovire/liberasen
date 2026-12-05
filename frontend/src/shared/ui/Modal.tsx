import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import "./Modal.scss";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  wide?: boolean;
}

export const Modal = ({ open, onClose, title, children, wide = false }: ModalProps) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="modal" role="dialog" aria-modal="true" onClick={onClose}>
      <div
        className={`modal__panel ${wide ? "modal__panel--wide" : ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal__header">
          {title && <h3 className="modal__title">{title}</h3>}
          <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="modal__body">{children}</div>
      </div>
    </div>,
    document.body,
  );
};
