"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useId, useState, type ReactNode } from "react";
import {
  crumbsForPath,
  isNavActive,
  isTriageSectionActive,
  V2_NAV_GROUPS,
  V2_NAV_SETTINGS,
  V2_NAV_TOP,
  type NavGroup,
  type NavItem,
} from "@/lib/v2/nav";
import { STANDARD_LABEL, STANDARD_SYNC_LABEL } from "@/lib/v2/standard-version";
import { changeRequestLabel, workspaceModeSubline, type WorkspaceMode } from "@/lib/v2/workspace-mode";
import type { WaitingOnYouItem } from "@/lib/v2/waiting-on-you";
import { AvatarMenu } from "./avatar-menu";
import { BottomBar } from "./bottom-bar";
import { IconChevron, IconMenu, IconSearch, navIconFor } from "./icons";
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
  standardLabel = STANDARD_LABEL,
  syncLabel = STANDARD_SYNC_LABEL,
  counts = {},
  waitingCount,
  waitingItems,
  initials = "HL",
  displayName = "Hearthline demo",
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navId = useId();
  const search = searchParams?.toString() ? `?${searchParams.toString()}` : "";
  const crumbs = crumbsForPath(pathname, search);
  const crLabel = changeRequestLabel(workspaceMode);
  const isDetail =
    /^\/(projects|knowledge-units|units|work|areas|sources)\/[^/]+/.test(pathname) ||
    pathname.startsWith("/triage/reviews/");

  const workGroup = V2_NAV_GROUPS.find((group) => group.id === "work");
  const otherGroups = V2_NAV_GROUPS.filter((group) => group.id !== "work");

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname, search]);

  useEffect(() => {
    if (!drawerOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setDrawerOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        router.push("/search");
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [router]);

  function renderNavItem(item: NavItem, opts?: { sub?: boolean }) {
    const Icon = navIconFor(item.href);
    const active = isNavActive(pathname, item.href, search);
    const count = item.countKey ? counts[item.countKey] : undefined;
    return (
      <Link
        key={`${item.href}-${item.label}`}
        href={item.href}
        className={`v2-ni${opts?.sub ? " sub" : ""}${active ? " on" : ""}`}
        aria-current={active ? "page" : undefined}
        onClick={() => setDrawerOpen(false)}
      >
        {opts?.sub ? null : <Icon />}
        {item.label}
        {count != null && count > 0 ? <span className="v2-ct">{count}</span> : null}
      </Link>
    );
  }

  function renderNavBranch(item: NavItem) {
    if (!item.children?.length) return renderNavItem(item);

    const ParentIcon = navIconFor(item.href);
    const parentActive = isNavActive(pathname, item.href, search);
    const parentCount = item.countKey ? counts[item.countKey] : undefined;
    const childTriageActive = item.children.some(
      (child) => child.href.startsWith("/triage") && isTriageSectionActive(pathname),
    );

    return (
      <div key={`${item.href}-${item.label}`}>
        <Link
          href={item.href}
          className={`v2-ni${parentActive ? " on" : ""}`}
          aria-current={parentActive ? "page" : undefined}
          onClick={() => setDrawerOpen(false)}
        >
          <ParentIcon />
          {item.label}
          {parentCount != null && parentCount > 0 ? <span className="v2-ct">{parentCount}</span> : null}
        </Link>
        {item.children.map((child) => {
          const childActive =
            child.href.startsWith("/triage") && childTriageActive
              ? true
              : isNavActive(pathname, child.href, search);
          const count = child.countKey ? counts[child.countKey] : undefined;
          return (
            <Link
              key={`${child.href}-${child.label}`}
              href={child.href}
              className={`v2-ni sub${childActive ? " on" : ""}`}
              aria-current={childActive ? "page" : undefined}
              onClick={() => setDrawerOpen(false)}
            >
              {child.label}
              {count != null && count > 0 ? <span className="v2-ct">{count}</span> : null}
            </Link>
          );
        })}
      </div>
    );
  }

  function renderGroup(group: NavGroup) {
    return (
      <section key={group.id}>
        <div className="v2-grp">
          {group.label}
          <IconChevron className="v2-ic" />
        </div>
        {group.items.map((item) => renderNavBranch(item))}
      </section>
    );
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
            <div className="v2-ws-row" style={{ display: "flex", alignItems: "center", gap: 0 }}>
              <AvatarMenu
                initials={initials}
                signedIn={signedIn}
                displayName={displayName}
                workspaceMode={workspaceMode}
                changeRequestCopy={crLabel}
                align="left"
                trigger={
                  <>
                    <span className="v2-ws-mark" aria-hidden="true">
                      {initials.slice(0, 1)}
                    </span>
                    <span className="v2-ws-copy" title={scopeNote ?? workspaceName}>
                      <b>{workspaceName}</b>
                      <small>{workspaceModeSubline(workspaceMode)}</small>
                    </span>
                    <IconChevron className="v2-ic v2-ws-chevron" />
                  </>
                }
              />
              <div className="v2-ws-tools">
                <WaitingBell count={waitingCount} items={waitingItems} />
                <Link href="/search" className="v2-ibtn" title="Search (⌘K)" aria-label="Search">
                  <IconSearch />
                </Link>
              </div>
            </div>

            <nav className="v2-nav" aria-label="Primary">
              {workGroup ? renderGroup(workGroup) : null}
              {V2_NAV_TOP.map((item) => renderNavItem(item))}
              {otherGroups.map((group) => renderGroup(group))}
            </nav>

            <div className="v2-side-foot">
              <div className="v2-mcp-indicator" aria-label="MCP connections">
                <span className="v2-mcp-dot" aria-hidden="true" />
                <span className="v2-mcp-copy">
                  <span className="v2-mcp-title">MCP · 3 connected</span>
                  <span className="v2-mcp-sub">Claude · Cursor · ChatGPT</span>
                </span>
              </div>
              {renderNavItem(V2_NAV_SETTINGS)}
              <div className="v2-side-sync">
                {standardLabel} · {syncLabel}
              </div>
            </div>
          </aside>
        </>
      ) : null}

      <div className={showNav ? "v2-main" : "v2-main v2-main-plain"}>
        <div className={showNav ? "v2-panel" : undefined}>
          {showNav ? (
            <header className="v2-top">
              {isDetail ? (
                <button type="button" className="v2-menu-toggle" aria-label="Back" onClick={() => router.back()}>
                  <IconChevron style={{ transform: "rotate(90deg)" }} />
                </button>
              ) : (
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
              )}
              <div className="v2-crumbs" aria-label="Breadcrumb">
                {crumbs.map((crumb, index) => (
                  <Fragment key={`${crumb.label}-${index}`}>
                    {index > 0 ? <span className="v2-sep">/</span> : null}
                    {index === crumbs.length - 1 ? <b>{crumb.label}</b> : <span>{crumb.label}</span>}
                  </Fragment>
                ))}
              </div>
              <div className="v2-top-actions">
                <WaitingBell count={waitingCount} items={waitingItems} />
              </div>
            </header>
          ) : null}
          <div id="main" className="v2-page" tabIndex={-1}>
            <div className="v2-page-pad">{children}</div>
          </div>
        </div>
      </div>
      {showNav ? <BottomBar /> : null}
    </div>
  );
}
