"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { WaitingOnYouItem } from "@/lib/v2/waiting-on-you";
import { IconBell } from "./icons";
import { StatusIcon } from "./status-icon";

const GROUP_META = {
  review: { label: "To review", kind: "Confirmed" as const },
  question: { label: "Questions for you", kind: "Unresolved" as const },
  unowned: { label: "Needs an owner", kind: "Proposed" as const },
};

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

  const groups = (["review", "question", "unowned"] as const).map((bucket) => ({
    bucket,
    label: GROUP_META[bucket].label,
    iconKind: GROUP_META[bucket].kind,
    items: items.filter((item) => item.kind === bucket),
  }));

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
          {items.length === 0 ? (
            <p className="v2-menu-empty">Nothing waiting right now.</p>
          ) : (
            groups.map((group, index) =>
              group.items.length === 0 ? null : (
                <div key={group.bucket}>
                  {index > 0 ? <div className="v2-msep" /> : null}
                  <div className="v2-mh">
                    {group.label} · {group.items.length}
                  </div>
                  <ul className="v2-bell-list">
                    {group.items.map((item) => (
                      <li key={item.id}>
                        <Link href={item.href} className="v2-mi" role="menuitem" onClick={() => setOpen(false)}>
                          <StatusIcon status={group.iconKind} kind={group.iconKind} />
                          <span className="v2-bell-title">{item.title}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ),
            )
          )}
          <div className="v2-msep" />
          <Link href="/triage" className="v2-mi v2-mi-footer" onClick={() => setOpen(false)}>
            Open triage
          </Link>
        </div>
      ) : null}
    </div>
  );
}
