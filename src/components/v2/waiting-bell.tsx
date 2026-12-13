"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { WaitingOnYouItem } from "@/lib/v2/waiting-on-you";
import { IconBell } from "./icons";

export function WaitingBell({
  count,
  items,
}: {
  count: number;
  items: WaitingOnYouItem[];
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const labelId = useId();

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const kindLabel = { review: "Review", question: "Question", unowned: "Unowned" } as const;

  return (
    <div className="v2-bell" ref={rootRef}>
      <button
        type="button"
        className={`v2-ibtn${open ? " open" : ""}`}
        aria-expanded={open}
        aria-controls={labelId}
        title="Waiting on you"
        onClick={() => setOpen((value) => !value)}
      >
        <IconBell />
        <span className="sr-only">Waiting on you</span>
        {count > 0 ? <span className="v2-bell-count">{count}</span> : <span className="v2-bell-count v2-bell-count-zero">0</span>}
      </button>
      {open ? (
        <div id={labelId} className="v2-menu v2-bell-menu" role="menu">
          <div className="v2-menu-who">
            <b>Waiting on you</b>
            <small>Pending reviews, owner questions, and unowned items — not assigned tasks.</small>
          </div>
          {items.length === 0 ? (
            <p className="v2-menu-empty">Nothing waiting right now.</p>
          ) : (
            <ul className="v2-bell-list">
              {items.map((item) => (
                <li key={item.id}>
                  <Link href={item.href} className="v2-mi" role="menuitem" onClick={() => setOpen(false)}>
                    <span className="v2-bell-kind">{kindLabel[item.kind]}</span>
                    <span className="v2-bell-title">{item.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href="/triage" className="v2-mi v2-mi-footer" onClick={() => setOpen(false)}>
            Open triage
          </Link>
        </div>
      ) : null}
    </div>
  );
}
