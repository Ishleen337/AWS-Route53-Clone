"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: "sm" | "md" | "lg" | "xl";
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const SIZE_CLASSES = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  size = "md",
  children,
  footer,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="aws-modal-title"
    >
      <div
        className={`aws-card flex max-h-[92vh] w-full flex-col overflow-hidden shadow-2xl ${SIZE_CLASSES[size]}`}
      >
        <div
          className="flex items-start justify-between border-b px-5 py-4"
          style={{ borderColor: "var(--aws-border)" }}
        >
          <div>
            <h2
              id="aws-modal-title"
              className="text-[18px] font-bold leading-6"
              style={{ color: "var(--aws-text-primary)" }}
            >
              {title}
            </h2>
            {subtitle && (
              <p
                className="mt-0.5 text-[13px]"
                style={{ color: "var(--aws-text-muted)" }}
              >
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 transition-colors hover:bg-black/10"
            style={{ color: "var(--aws-text-muted)" }}
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {footer && (
          <div
            className="flex flex-wrap items-center justify-end gap-2.5 border-t px-4 py-3 sm:px-5"
            style={{
              borderColor: "var(--aws-border)",
              backgroundColor: "var(--aws-table-header)",
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
