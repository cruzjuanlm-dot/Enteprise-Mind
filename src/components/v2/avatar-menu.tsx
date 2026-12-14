"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  oppositeWorkspaceMode,
  WORKSPACE_MODE_COOKIE,
  workspaceModeLabel,
  type WorkspaceMode,
} from "@/lib/v2/workspace-mode";
import { IconAdmin, IconKey, IconMode, IconSignOut, IconUser } from "./icons";

export function AvatarMenu({
  initials,
  signedIn,
  displayName,
  workspaceMode,
  changeRequestCopy,
  align = "right",
  trigger,
}: {
  initials: string;
  signedIn: boolean;
  displayName: string;
  workspaceMode: WorkspaceMode;
  changeRequestCopy: string;
  align?: "left" | "right";
  /** Optional custom trigger (workspace switcher). Defaults to initials avatar. */
  trigger?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState(workspaceMode);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    setMode(workspaceMode);
  }, [workspaceMode]);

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

  function toggleMode() {
    const next = oppositeWorkspaceMode(mode);
    setMode(next);
    document.cookie = `${WORKSPACE_MODE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    window.location.reload();
  }

  return (
    <div className="v2-avatar-wrap" ref={rootRef}>
      {trigger ? (
        <button
          type="button"
          className="v2-ws"
          aria-expanded={open}
          aria-controls={menuId}
          aria-haspopup="menu"
          title={displayName}
          onClick={() => setOpen((value) => !value)}
        >
          {trigger}
        </button>
      ) : (
        <button
          type="button"
          className={`v2-av${open ? " open" : ""}`}
          aria-expanded={open}
          aria-controls={menuId}
          aria-haspopup="menu"
          title={displayName}
          onClick={() => setOpen((value) => !value)}
        >
          {initials}
        </button>
      )}
      {open ? (
        <div id={menuId} className={`v2-menu v2-avatar-menu${align === "left" ? " v2-menu-left" : ""}`} role="menu">
          <div className="v2-menu-who">
            <b>{displayName}</b>
            <small>
              {workspaceModeLabel(mode)} · {changeRequestCopy}
            </small>
          </div>
          <div className="v2-mh">Workspace mode</div>
          <button
            type="button"
            className={`v2-mi${mode === "qwedia" ? " on" : ""}`}
            role="menuitemradio"
            aria-checked={mode === "qwedia"}
            onClick={() => {
              if (mode !== "qwedia") toggleMode();
              else setOpen(false);
            }}
          >
            <IconMode />
            Qwedia
            {mode === "qwedia" ? <span className="v2-mi-h">Current</span> : null}
          </button>
          <button
            type="button"
            className={`v2-mi${mode === "flux" ? " on" : ""}`}
            role="menuitemradio"
            aria-checked={mode === "flux"}
            onClick={() => {
              if (mode !== "flux") toggleMode();
              else setOpen(false);
            }}
          >
            <IconMode />
            GitHub
            {mode === "flux" ? <span className="v2-mi-h">Current</span> : null}
          </button>
          <div className="v2-msep" />
          <Link href="/profile" className="v2-mi" role="menuitem" onClick={() => setOpen(false)}>
            <IconUser />
            Profile
          </Link>
          <Link href="/tokens" className="v2-mi" role="menuitem" onClick={() => setOpen(false)}>
            <IconKey />
            Tokens
          </Link>
          <Link href="/admin" className="v2-mi" role="menuitem" onClick={() => setOpen(false)}>
            <IconAdmin />
            Admin
          </Link>
          <div className="v2-msep" />
          {signedIn ? (
            <form action="/api/auth/logout" method="post">
              <button type="submit" className="v2-mi" role="menuitem">
                <IconSignOut />
                Sign out
              </button>
            </form>
          ) : (
            <Link href="/login" className="v2-mi" role="menuitem" onClick={() => setOpen(false)}>
              <IconSignOut />
              Sign in
            </Link>
          )}
        </div>
      ) : null}
    </div>
  );
}
