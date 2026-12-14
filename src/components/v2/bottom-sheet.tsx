"use client";

import { useEffect, type ReactNode } from "react";

export function BottomSheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <button type="button" className="v2-sheet-backdrop" aria-label="Close sheet" onClick={onClose} />
      <div className="v2-sheet" role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : "Sheet"}>
        {title ? (
          <div className="v2-sheet-h">
            <span className="sp" style={{ flex: 1 }}>
              {title}
            </span>
            <button type="button" className="v2-ph-ic" aria-label="Close" onClick={onClose}>
              ×
            </button>
          </div>
        ) : null}
        <div className="v2-sheet-b">{children}</div>
      </div>
    </>
  );
}

export function BottomSheetRow({
  label,
  children,
}: {
  label: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="v2-sheet-row">
      <span className="v2-props-k">{label}</span>
      <span className="v2-props-v">{children}</span>
    </div>
  );
}
