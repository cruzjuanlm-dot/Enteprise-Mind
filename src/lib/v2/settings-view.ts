/** Settings nav + fixture values for the v4 Settings screen (I2). Display-only. */

export type SettingsNavItem = {
  id: string;
  label: string;
  /** Linked destinations that already exist; others render as disabled text. */
  href?: string;
  disabled?: boolean;
};

export type SettingsNavGroup = {
  id: string;
  label: string;
  items: SettingsNavItem[];
};

/** Fixture Approvals values (flags F6). Display-only. */
export const SETTINGS_APPROVALS_FIXTURE = {
  whoCanApprove: "Project stewards",
  requestChangesBlocks: false,
  bellCounts: "3 kinds",
} as const;

/** Fixture Privacy values (flags F11, F14). Display-only. */
export const SETTINGS_PRIVACY_FIXTURE = {
  storeTranscriptsPrivately: true,
  whoCanOpenTranscript: "Stewards",
} as const;

/** Flat list of section ids that have on-page content. */
export const SETTINGS_CONTENT_SECTIONS = ["general", "approvals", "privacy"] as const;

export type SettingsContentSection = (typeof SETTINGS_CONTENT_SECTIONS)[number];

export function settingsNavGroups(options?: { includeAdmin?: boolean }): SettingsNavGroup[] {
  const accountItems: SettingsNavItem[] = [
    { id: "profile", label: "Profile", href: "/profile" },
    { id: "notifications", label: "Notifications", disabled: true },
  ];
  if (options?.includeAdmin) {
    accountItems.push({ id: "admin", label: "Admin", href: "/admin" });
  }

  return [
    {
      id: "workspace",
      label: "Workspace",
      items: [
        { id: "general", label: "General", href: "/settings" },
        { id: "members", label: "Members and roles", disabled: true },
        { id: "workspace-mode", label: "Workspace mode", disabled: true },
        { id: "standard", label: "Standard", disabled: true },
        { id: "integrations", label: "Integrations", disabled: true },
        { id: "tokens", label: "Access tokens", href: "/tokens" },
      ],
    },
    {
      id: "account",
      label: "Account",
      items: accountItems,
    },
  ];
}
