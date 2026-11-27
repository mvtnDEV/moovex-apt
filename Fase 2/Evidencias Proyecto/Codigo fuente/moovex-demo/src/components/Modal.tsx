"use client";

import { ReactNode, useEffect } from "react";
import { IconClose } from "./icons";

export function Modal({
  title,
  description,
  onClose,
  children,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full max-w-[420px] animate-fade-in rounded-t-2xl border border-ink-100 bg-surface shadow-pop sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-ink-100 px-5 py-4">
          <div>
            <h3 className="text-[15px] font-semibold tracking-tight text-ink-900">{title}</h3>
            {description && <p className="mt-1 text-[13px] text-ink-500">{description}</p>}
          </div>
          <button
            onClick={onClose}
            className="-mr-1 rounded-md p-1.5 text-ink-400 transition-colors hover:bg-ink-50 hover:text-ink-900"
            aria-label="Cerrar"
          >
            <IconClose size={17} />
          </button>
        </div>
        <div className="px-5 py-5">{children}</div>
      </div>
    </div>
  );
}
