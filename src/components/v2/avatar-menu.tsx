"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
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
}: {
  initials: string;
  signedIn: boolean;
  displayName: string;
  workspaceMode: WorkspaceMode;
  changeRequestCopy: string;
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
      {open ? (
        <div id={menuId} className="v2-menu v2-avatar-menu" role="menu">
          <div className="v2-menu-who">
            <b>{displayName}</b>
            <small>
              {workspaceModeLabel(mode)} · {changeRequestCopy}
            </small>
          </div>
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
          <button type="button" className="v2-mi" role="menuitem" onClick={toggleMode}>
            <IconMode />
            Workspace mode
            <span className="v2-mi-h">Switch to {workspaceModeLabel(oppositeWorkspaceMode(mode))}</span>
          </button>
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
