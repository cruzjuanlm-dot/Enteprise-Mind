"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { crumbsForPath, isNavActive, V2_NAV_GROUPS } from "@/lib/v2/nav";
import { changeRequestLabel, workspaceModeSubline, type WorkspaceMode } from "@/lib/v2/workspace-mode";
import type { WaitingOnYouItem } from "@/lib/v2/waiting-on-you";
import { AvatarMenu } from "./avatar-menu";
import { IconCapture, IconChevron, IconMenu, IconSearch, LedgerMark, navIconFor } from "./icons";
import { WaitingBell } from "./waiting-bell";

export type AppShellProps = {
  showNav: boolean;
  signedIn?: boolean;
  workspaceName: string;
  workspaceMode: WorkspaceMode;
  scopeNote?: string | null;
  standardLabel?: string;
  syncLabel?: string;
  counts?: Record<string, number>;
  waitingCount: number;
  waitingItems: WaitingOnYouItem[];
  initials?: string;
  displayName?: string;
  children: ReactNode;
};

export function AppShell({
  showNav,
  signedIn = false,
  workspaceName,
  workspaceMode,
  scopeNote = null,
  standardLabel = "@valueflux/standard 2.0.0",
  syncLabel = "Synced just now",
  counts = {},
  waitingCount,
  waitingItems,
  initials = "HL",
  displayName = "Hearthline demo",
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navId = useId();
  const crumbs = crumbsForPath(pathname);
  const modeColor = workspaceMode === "flux" ? "var(--flux-on-dark)" : "var(--qwedia-on-dark)";
  const modeDot = workspaceMode === "flux" ? "#5B8BD0" : "#2FA58A";
  const crLabel = changeRequestLabel(workspaceMode);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setDrawerOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  function onSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    router.push(value ? `/search?q=${encodeURIComponent(value)}` : "/search");
  }

  return (
    <div className="v2-shell" data-mode={workspaceMode}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      {showNav ? (
        <>
          {drawerOpen ? (
            <button type="button" className="v2-drawer-backdrop" aria-label="Close menu" onClick={() => setDrawerOpen(false)} />
          ) : null}
          <aside className="v2-side" data-open={drawerOpen ? "true" : "false"} id={navId}>
            <Link href="/projects" className="v2-brand" onClick={() => setDrawerOpen(false)}>
              <LedgerMark />
              Flux
            </Link>
            <div className="v2-ws" title={scopeNote ?? workspaceName}>
              <span className="v2-ws-dot" style={{ background: modeDot }} />
              <span>
                <b>{workspaceName}</b>
                <small style={{ color: modeColor }}>{workspaceModeSubline(workspaceMode)}</small>
              </span>
              <IconChevron className="v2-ic v2-ws-chevron" />
            </div>
            <nav className="v2-nav" aria-label="Primary">
              {V2_NAV_GROUPS.map((group) => (
                <section key={group.id}>
                  <div className="v2-grp">
                    <IconChevron className="v2-ic" />
                    {group.label}
                  </div>
                  {group.items.map((item) => {
                    const Icon = navIconFor(item.href);
                    const active = isNavActive(pathname, item.href);
                    const count = item.countKey ? counts[item.countKey] : undefined;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`v2-ni${active ? " on" : ""}`}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setDrawerOpen(false)}
                      >
                        <Icon />
                        {item.label}
                        {count != null && count > 0 ? <span className="v2-ct">{count}</span> : null}
                      </Link>
                    );
                  })}
                </section>
              ))}
            </nav>
            <div className="v2-side-foot">
              {standardLabel}
              <br />
              {syncLabel}
            </div>
          </aside>
        </>
      ) : null}

      <div className={showNav ? "v2-main" : "v2-main v2-main-plain"}>
        <header className="v2-top">
          {showNav ? (
            <button
              type="button"
              className="v2-menu-toggle"
              aria-expanded={drawerOpen}
              aria-controls={navId}
              onClick={() => setDrawerOpen((value) => !value)}
            >
              <IconMenu />
              <span className="sr-only">Menu</span>
            </button>
          ) : null}
          <div className="v2-crumbs" aria-label="Breadcrumb">
            {crumbs.map((crumb, index) => (
              <Fragment key={`${crumb.label}-${index}`}>
                {index > 0 ? <span className="v2-sep">/</span> : null}
                {crumb.href ? (
                  <Link href={crumb.href}>{crumb.label}</Link>
                ) : index === crumbs.length - 1 ? (
                  <b>{crumb.label}</b>
                ) : (
                  <span>{crumb.label}</span>
                )}
              </Fragment>
            ))}
          </div>
          <form className="v2-search" action="/search" method="get" onSubmit={onSearch}>
            <IconSearch />
            <label className="sr-only" htmlFor="v2-header-search">
              Search units, systems, entities
            </label>
            <input
              id="v2-header-search"
              name="q"
              type="search"
              placeholder="Search units, systems, entities"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <kbd>⌘K</kbd>
          </form>
          <div className="v2-top-actions">
            <Link href="/capture" className="v2-btn v2-btn-primary v2-new-capture">
              <IconCapture />
              New capture
            </Link>
            <WaitingBell count={waitingCount} items={waitingItems} />
            <AvatarMenu
              initials={initials}
              signedIn={signedIn}
              displayName={displayName}
              workspaceMode={workspaceMode}
              changeRequestCopy={crLabel}
            />
          </div>
        </header>
        <div id="main" className="v2-page" tabIndex={-1}>
          {children}
        </div>
      </div>
    </div>
  );
}
