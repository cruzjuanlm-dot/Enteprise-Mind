import Link from "next/link";
import type { ReactNode } from "react";
import {
  SETTINGS_APPROVALS_FIXTURE,
  SETTINGS_PRIVACY_FIXTURE,
} from "@/lib/v2/settings-view";
import { STANDARD_VERSION } from "@/lib/v2/standard-version";
import type { WorkspaceMode } from "@/lib/v2/workspace-mode";
import { workspaceModeLabel } from "@/lib/v2/workspace-mode";

function Chevron() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DisplaySelect({ label, value }: { label: string; value: string }) {
  return (
    <button type="button" className="set-select" aria-disabled="true" title="Display only — not saved yet">
      <span className="sr-only">{label}: </span>
      {value}
      <Chevron />
    </button>
  );
}

function DisplayToggle({ label, on }: { label: string; on: boolean }) {
  return (
    <span
      className={`set-toggle${on ? " is-on" : ""}`}
      role="switch"
      aria-checked={on}
      aria-disabled="true"
      aria-label={label}
      title="Display only — not saved yet"
      tabIndex={0}
    >
      <i />
    </span>
  );
}

function SettingRow({
  title,
  description,
  control,
}: {
  title: string;
  description: string;
  control: ReactNode;
}) {
  return (
    <div className="set-row">
      <div className="set-row-copy">
        <div className="set-row-title">{title}</div>
        <div className="set-row-desc">{description}</div>
      </div>
      {control}
    </div>
  );
}

export function SettingsSections({
  workspaceName,
  workspaceMode,
}: {
  workspaceName: string;
  workspaceMode: WorkspaceMode;
}) {
  const approvals = SETTINGS_APPROVALS_FIXTURE;
  const privacy = SETTINGS_PRIVACY_FIXTURE;

  return (
    <div className="set-sections">
      <section id="general" className="set-block">
        <h1 className="set-h1">General</h1>
        <p className="set-lead">Settings for {workspaceName}.</p>
        <div className="set-card">
          <SettingRow
            title="Workspace name"
            description="Shown in the sidebar and in change requests"
            control={
              <span className="set-input" title="Display only — not saved yet" tabIndex={0}>
                {workspaceName}
              </span>
            }
          />
          <SettingRow
            title="Workspace mode"
            description='Qwedia keeps units in a managed store and says “Change request”'
            control={<DisplaySelect label="Workspace mode" value={workspaceModeLabel(workspaceMode)} />}
          />
          <SettingRow
            title="Standard version"
            description="Every unit is checked against this version"
            control={<DisplaySelect label="Standard version" value={STANDARD_VERSION} />}
          />
        </div>
      </section>

      <section id="approvals" className="set-block">
        <h2 className="set-h2">Approvals</h2>
        <div className="set-card">
          <SettingRow
            title="Who can approve"
            description="Stewards of a project approve its change requests"
            control={<DisplaySelect label="Who can approve" value={approvals.whoCanApprove} />}
          />
          <SettingRow
            title="Request changes blocks approval"
            description="Off: requested changes are a note, not a block"
            control={
              <DisplayToggle label="Request changes blocks approval" on={approvals.requestChangesBlocks} />
            }
          />
          <SettingRow
            title="Bell counts"
            description="Reviews, questions for you and items without an owner"
            control={<DisplaySelect label="Bell counts" value={approvals.bellCounts} />}
          />
        </div>
      </section>

      <section id="privacy" className="set-block">
        <h2 className="set-h2">Privacy</h2>
        <div className="set-card">
          <SettingRow
            title="Store transcripts privately"
            description="Units keep only short quotes. Opening a transcript is logged"
            control={
              <DisplayToggle label="Store transcripts privately" on={privacy.storeTranscriptsPrivately} />
            }
          />
          <SettingRow
            title="Who can open a transcript"
            description="Every open is written to the audit log"
            control={<DisplaySelect label="Who can open a transcript" value={privacy.whoCanOpenTranscript} />}
          />
        </div>
      </section>

      <p className="set-footnote">
        Every control on this page is display-only. Nothing is saved.{" "}
        <Link href="/tokens">Access tokens</Link> and <Link href="/profile">Profile</Link> open their own pages.
      </p>
    </div>
  );
}
