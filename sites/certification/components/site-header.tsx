"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { primaryNav } from "@/lib/site";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  function current(href: string): boolean {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function toggle() {
    setOpen((value) => {
      const next = !value;
      requestAnimationFrame(() => {
        if (next) firstLinkRef.current?.focus();
        else buttonRef.current?.focus();
      });
      return next;
    });
  }

  return (
    <header className="site-header">
      <div className="frame header-bar">
        <Link href="/" className="wordmark">
          <svg className="wordmark-mark" viewBox="0 0 22 28" aria-hidden="true">
            <path d="M3 2.5h11.2L19 7.2V25.5H3V2.5z" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M14.2 2.7V7.2H19" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M6.5 12.5h9M6.5 16.5h9M6.5 20.5h5.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
          <span className="wordmark-copy">
            <span className="wordmark-name">Value Cycle</span>
            <span className="wordmark-meta">Framework Certification</span>
          </span>
        </Link>
        <button
          ref={buttonRef}
          type="button"
          className="menu-button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={toggle}
        >
          {open ? "Close" : "Menu"}
        </button>
        <nav id={panelId} className={open ? "site-nav open" : "site-nav"} aria-label="Primary">
          {primaryNav.map((link, index) => (
            <Link
              key={link.href}
              href={link.href}
              ref={index === 0 ? firstLinkRef : undefined}
              aria-current={current(link.href) ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
