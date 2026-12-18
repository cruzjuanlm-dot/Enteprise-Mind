"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { settingsNavGroups, type SettingsNavGroup } from "@/lib/v2/settings-view";

function BackIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M10 4L6 8l4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SettingsNav({
  groups,
  activeId,
  onSelect,
}: {
  groups: SettingsNavGroup[];
  activeId: string;
  onSelect?: (id: string) => void;
}) {
  return (
    <nav className="set-nav" aria-label="Settings">
      <Link href="/projects" className="set-nav-back">
        <BackIcon />
        Back to app
      </Link>
      {groups.map((group) => (
        <div key={group.id} className="set-nav-group">
          <div className="set-nav-label">{group.label}</div>
          {group.items.map((item) => {
            if (item.href && item.href !== "/settings") {
              return (
                <Link key={item.id} href={item.href} className="set-nav-item">
                  {item.label}
                </Link>
              );
            }
            if (item.disabled) {
              return (
                <span key={item.id} className="set-nav-item is-disabled" aria-disabled="true" title="Not available yet">
                  {item.label}
                </span>
              );
            }
            const active = activeId === item.id || (item.id === "general" && activeId === "general");
            return (
              <button
                key={item.id}
                type="button"
                className={`set-nav-item${active ? " on" : ""}`}
                onClick={() => onSelect?.(item.id)}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

/**
 * Linear-style settings chrome: left nav + content.
 * On phone, nav is the first screen; choosing General opens content with Back.
 */
export function SettingsShell({
  children,
  includeAdmin = false,
}: {
  children: ReactNode;
  includeAdmin?: boolean;
}) {
  const groups = settingsNavGroups({ includeAdmin });
  const [phoneScreen, setPhoneScreen] = useState<"nav" | "content">("nav");

  return (
    <div className={`set-shell${phoneScreen === "content" ? " is-content" : ""}`}>
      <div className="set-nav-pane">
        <SettingsNav groups={groups} activeId="general" onSelect={() => setPhoneScreen("content")} />
      </div>
      <div className="set-content-pane">
        <button type="button" className="set-phone-back" onClick={() => setPhoneScreen("nav")}>
          <BackIcon />
          Settings
        </button>
        {children}
      </div>
    </div>
  );
}
