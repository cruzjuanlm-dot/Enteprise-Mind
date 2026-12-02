"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";

const GROUPS: { label: string; items: { href: string; label: string }[] }[] = [
  {
    label: "Registry",
    items: [
      { href: "/", label: "Overview" },
      { href: "/catalog", label: "Catalog" },
      { href: "/entities", label: "Entities" },
      { href: "/search", label: "Search" },
    ],
  },
  {
    label: "Work",
    items: [
      { href: "/compile", label: "Compile" },
      { href: "/departments", label: "Departments" },
      { href: "/jobs", label: "Jobs" },
      { href: "/tokens", label: "Tokens" },
    ],
  },
  {
    label: "Capture",
    items: [
      { href: "/meetings", label: "Meetings" },
      { href: "/review", label: "Review" },
      { href: "/proposals", label: "Proposals" },
      { href: "/ingest", label: "Ingest" },
      { href: "/admin", label: "Admin" },
    ],
  },
];

const TITLES: [string, string][] = [
  ["/catalog", "Catalog"],
  ["/entities", "Entities"],
  ["/search", "Search"],
  ["/meetings", "Meetings"],
  ["/review", "Review"],
  ["/admin", "Admin"],
  ["/compile", "Compile"],
  ["/departments", "Departments"],
  ["/jobs", "Jobs"],
  ["/tokens", "Tokens"],
  ["/proposals", "Proposals"],
  ["/ingest", "Ingest"],
  ["/login", "Sign in"],
  ["/areas", "Core"],
  ["/work", "Project"],
  ["/units", "Unit"],
  ["/projects", "Project"],
];

export function AppFrame({
  showNav,
  signedIn = false,
  scope,
  note,
  envLabel = "flux_db · Git",
  counts = {},
  children,
}: {
  showNav: boolean;
  signedIn?: boolean;
  scope: string;
  note: string | null;
  envLabel?: string;
  counts?: Record<string, number>;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [closedGroups, setClosedGroups] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const labelId = useId();
  const menuRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const media = window.matchMedia("(max-width: 620px)");
    if (!media.matches) return;
    const items = menuItems();
    items.find((item) => item.tagName === "A")?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = menuItems();
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  function onSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    router.push(value ? `/search?q=${encodeURIComponent(value)}` : "/search");
  }

  const navigation = showNav;
  const title = titleFor(pathname);

  return (
    <div className="app-shell">
      <a className="skip" href="#main">
        Skip to content
      </a>
      {navigation ? (
        <aside className="sidebar" data-menu={menuOpen ? "open" : "closed"}>
          <Link href="/" className="brand">
            <LedgerMark />
            <span className="brand-copy">
              <strong>Flux</strong>
              <small>Knowledge capture</small>
            </span>
          </Link>
          <button
            ref={menuRef}
            className="apps-menu-label"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="app-nav"
            onClick={() => setMenuOpen((value) => !value)}
          >
            Apps menu
          </button>
          <nav id="app-nav" className="apps-menu" aria-labelledby={labelId}>
            <p id={labelId} className="sr-only">
              Apps menu
            </p>
            {GROUPS.map((group) => {
              const open = !closedGroups.includes(group.label);
              return (
                <section key={group.label}>
                  <button
                    className="nav-group"
                    type="button"
                    aria-expanded={open}
                    onClick={() =>
                      setClosedGroups((current) =>
                        open ? [...current, group.label] : current.filter((item) => item !== group.label),
                      )
                    }
                  >
                    <Caret />
                    {group.label}
                  </button>
                  {open ? (
                    <div className="nav-children">
                      {group.items.map((item) => {
                        const count = counts[item.href];
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            className={`nav-item nested${currentLink(pathname, item.href) ? " active" : ""}`}
                            aria-current={currentLink(pathname, item.href) ? "page" : undefined}
                            onClick={() => setMenuOpen(false)}
                          >
                            <NavIcon href={item.href} />
                            {item.label}
                            {count != null && count > 0 ? <small>{count}</small> : null}
                          </Link>
                        );
                      })}
                    </div>
                  ) : null}
                </section>
              );
            })}
          </nav>
          <div className="sidebar-context">
            <strong>Knowledge base</strong>
            <small>{scope}</small>
            {note ? <small>{note}</small> : null}
          </div>
        </aside>
      ) : null}
      <div className={navigation ? "workspace" : "workspace workspace-plain"}>
        <header className="app-header">
          <h1>{title}</h1>
          <div className="header-tools">
            <form className="header-search-form" action="/search" method="get" onSubmit={onSearch}>
              <label className="sr-only" htmlFor="header-search">
                Search units
              </label>
              <input
                id="header-search"
                className="header-search"
                name="q"
                type="search"
                placeholder="Search units"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </form>
            <Link className="btn header-task" href="/review">
              Review
            </Link>
            <span className="env-badge">
              <i />
              {envLabel}
            </span>
            {signedIn ? (
              <form action="/api/auth/logout" method="post">
                <button className="avatar" type="submit" title="Sign out">
                  HL
                </button>
              </form>
            ) : (
              <Link className="avatar" href="/login" title="Sign in">
                HL
              </Link>
            )}
          </div>
        </header>
        <div id="main" className="page" tabIndex={-1}>
          {children}
        </div>
      </div>
    </div>
  );
}

function titleFor(pathname: string): string {
  if (pathname === "/") return "Overview";
  const match = TITLES.find(([href]) => pathname === href || pathname.startsWith(`${href}/`));
  return match?.[1] ?? "Flux";
}

function currentLink(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function menuItems(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>("#app-nav a, #app-nav button")];
}

function Caret() {
  return (
    <svg className="caret" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2.5 4.5 L6 8 L9.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function LedgerMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 22 28" aria-hidden="true">
      <path d="M3 2.5h11.2L19 7.2V25.5H3V2.5z" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M14.2 2.7V7.2H19" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M6.5 12.5h9M6.5 16.5h9M6.5 20.5h5.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function NavIcon({ href }: { href: string }) {
  const paths: Record<string, string> = {
    "/": "M3 4h10M3 8h10M3 12h6",
    "/catalog": "M3 3h6v6H3zM9 9h6v6H9z",
    "/entities": "M3 5h12M3 9h12M3 13h8",
    "/search": "M7 7m-3.2 0a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0M10.2 10.2L13.5 13.5",
    "/compile": "M3 4h12v10H3zM6 8h6",
    "/departments": "M3 12V4h5v8M8 12V7h6v5",
    "/jobs": "M4 4h9l2 2v8H4z",
    "/tokens": "M4 8h10v5H4zM6 8V6.5a3 3 0 0 1 6 0V8",
    "/meetings": "M3 5h12v9H3zM3 8h12",
    "/review": "M4 4h7l3 3v7H4zM7 10h5",
    "/proposals": "M4 3h10v12H4zM7 7h4M7 10h4",
    "/ingest": "M8 3v8M5 8l3 3 3-3M4 14h10",
    "/admin": "M8 3.5l1.2 2.4 2.6.4-1.9 1.8.5 2.6L8 9.6 5.6 10.7l.5-2.6L4.2 6.3l2.6-.4z",
  };
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d={paths[href] ?? "M3 4h10M3 8h10M3 12h6"} fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}
