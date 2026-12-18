import { DOMAINS, TYPE_CODES, TYPE_LABEL, UNIT_STATUSES, type TypeCode, type UnitDomain } from "@/lib/frontmatter";
import type { UnitIndexEntry } from "@/lib/unit-index";
import { sampleReviewChangeRequests } from "@/lib/v2/review-fixtures";

/** Filter chips include DES (des-pack) even though core TYPE_CODES omit it. */
export const UNIT_FILTER_TYPES = [...TYPE_CODES, "DES"] as const;
export type UnitFilterType = (typeof UNIT_FILTER_TYPES)[number];

export const UNIT_TYPE_LABEL: Record<UnitFilterType, string> = {
  ...TYPE_LABEL,
  DES: "Design specification",
};

/** View-bar type pills (All / Decisions / Rules / Requirements / Questions). */
export const UNIT_TYPE_TABS = [
  { id: "all", label: "All units", type: null },
  { id: "decisions", label: "Decisions", type: "DEC" },
  { id: "rules", label: "Rules", type: "BR" },
  { id: "requirements", label: "Requirements", type: "REQ" },
  { id: "questions", label: "Questions", type: "OQ" },
] as const;

/** Status group order for the Linear issue list (G1). */
export const UNIT_STATUS_GROUP_ORDER = [
  "Unresolved",
  "Proposed",
  "Confirmed",
  "Superseded",
  "Rejected",
] as const;

export type UnitStatusGroupLabel = (typeof UNIT_STATUS_GROUP_ORDER)[number];

export type UnitListFilters = {
  type?: string | null;
  status?: string | null;
  domain?: string | null;
  project?: string | null;
  q?: string | null;
};

export type UnitListRow = {
  unit: UnitIndexEntry;
  displayId: string;
  status: string;
  typeLabel: string;
  typeEntity: UnitTypeEntity;
  ownerLabel: string;
  dateLabel: string;
  /** Short CR id when the unit is in an open change request (Proposed only). */
  changeRequestId: string | null;
};

export type UnitStatusGroup = {
  status: UnitStatusGroupLabel;
  label: string;
  units: UnitListRow[];
};

/** App-layer task fields outside the 13 core KU fields (flag F10). */
export type UnitTaskFields = {
  due: string | null;
  dependsOn: string | null;
  approval: string | null;
};

export type UnitTypeEntity = "role" | "team" | "system" | "data" | "term" | "unit";

/** Fixture due / depends / approval by unit display id (Hearthline / Kilnwatch only). */
const UNIT_TASK_FIELD_FIXTURES: Record<string, UnitTaskFields> = {
  "DEC-01": { due: "2026-12-20", dependsOn: "DS-01", approval: "Change request #38" },
  "DES-01": { due: "2026-12-18", dependsOn: "REQ-02", approval: "Change request #42" },
};

export function parseUnitListFilters(params: Record<string, string | string[] | undefined>): UnitListFilters {
  return {
    type: first(params.type),
    status: first(params.status),
    domain: first(params.domain),
    project: first(params.project),
    q: first(params.q),
  };
}

export function filterUnits(units: UnitIndexEntry[], filters: UnitListFilters): UnitIndexEntry[] {
  const type = normalizeToken(filters.type);
  const status = normalizeToken(filters.status);
  const domain = normalizeToken(filters.domain);
  const project = normalizeToken(filters.project);
  const q = (filters.q ?? "").trim().toLowerCase();

  return units.filter((unit) => {
    if (type && unit.type.toLowerCase() !== type && !(type === "des" && String(unit.type).toUpperCase() === "DES")) {
      return false;
    }
    if (status && normalizeStatus(unit.status).toLowerCase() !== status) return false;
    if (domain && (unit.domain ?? "").toLowerCase() !== domain) return false;
    if (project) {
      const slug = unit.project.replace(/^project\./, "").toLowerCase();
      const raw = unit.project.toLowerCase();
      if (slug !== project && raw !== project) return false;
    }
    if (q) {
      const hay = `${unit.id} ${unit.title} ${unit.owner} ${unit.project}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function unitFilterHref(base: string, filters: UnitListFilters, patch: Partial<UnitListFilters>): string {
  const next: UnitListFilters = { ...filters, ...patch };
  const query = new URLSearchParams();
  if (next.type) query.set("type", next.type);
  if (next.status) query.set("status", next.status);
  if (next.domain) query.set("domain", next.domain);
  if (next.project) query.set("project", next.project);
  if (next.q) query.set("q", next.q);
  const qs = query.toString();
  return qs ? `${base}?${qs}` : base;
}

export function projectOptions(units: UnitIndexEntry[]): { value: string; label: string }[] {
  const seen = new Map<string, string>();
  for (const unit of units) {
    const value = unit.project.replace(/^project\./, "") || unit.project;
    if (!value) continue;
    seen.set(value, unit.project.startsWith("project.") ? value : unit.project);
  }
  return [...seen.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([value, label]) => ({ value, label }));
}

export function normalizeStatus(status: string): string {
  const key = status.trim().toLowerCase();
  if (key === "accepted" || key === "confirmed") return "Confirmed";
  if (key === "draft" || key === "proposed") return "Proposed";
  if (key === "unresolved") return "Unresolved";
  if (key === "rejected") return "Rejected";
  if (key === "superseded") return "Superseded";
  return status;
}

export function isUnitFilterType(value: string): value is UnitFilterType {
  return (UNIT_FILTER_TYPES as readonly string[]).includes(value);
}

export function isUnitStatus(value: string): boolean {
  return (UNIT_STATUSES as readonly string[]).includes(value) || value === "Confirmed" || value === "Proposed";
}

export function isUnitDomain(value: string): value is UnitDomain {
  return (DOMAINS as readonly string[]).includes(value);
}

export function typeCodeLabel(type: string): string {
  const upper = type.toUpperCase();
  if (upper in UNIT_TYPE_LABEL) return UNIT_TYPE_LABEL[upper as UnitFilterType];
  if ((TYPE_CODES as readonly string[]).includes(upper)) return TYPE_LABEL[upper as TypeCode];
  return type;
}

/** Short ID for list/detail chrome: kilnwatch-seed-DEC-01 → DEC-01. */
export function unitDisplayId(id: string): string {
  const match = id.match(/([A-Z]{2,3}-\d+)$/i);
  if (match) return match[1]!.toUpperCase();
  const parts = id.split(/[-_./]/);
  return parts[parts.length - 1] ?? id;
}

/** Colored-dot entity kind for a unit type chip (matches v4-linear entity tokens). */
export function unitTypeEntity(type: string): UnitTypeEntity {
  switch (String(type).toUpperCase()) {
    case "DEC":
      return "role";
    case "REQ":
      return "data";
    case "BR":
    case "ARC":
    case "DES":
      return "system";
    case "WF":
      return "team";
    case "DS":
      return "term";
    case "OQ":
      return "unit";
    default:
      return "term";
  }
}

/**
 * CR chip rule: show only when status is Proposed and the unit's display id
 * (or full id) appears in an open change-request changes list.
 */
export function changeRequestForUnit(unit: UnitIndexEntry): string | null {
  if (normalizeStatus(unit.status) !== "Proposed") return null;
  const keys = new Set([unit.id.toUpperCase(), unitDisplayId(unit.id).toUpperCase()]);
  for (const cr of sampleReviewChangeRequests()) {
    if (cr.status !== "Open") continue;
    const hit = cr.changes.some((change) => keys.has(change.id.toUpperCase()));
    if (hit) return cr.shortId;
  }
  return null;
}

export function unitOwnerLabel(unit: UnitIndexEntry, names?: Map<string, string>): string {
  if (!unit.owner || unit.owner === "unknown") return "No owner yet";
  return names?.get(unit.owner) ?? unit.owner.replace(/^person-role\./, "").replace(/-/g, " ");
}

export function unitDateLabel(unit: UnitIndexEntry): string {
  if (!unit.meetingDate) return "—";
  const date = new Date(`${unit.meetingDate}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return unit.meetingDate;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export function unitInitials(label: string): string {
  if (label === "No owner yet") return "?";
  const parts = label.trim().split(/\s+/);
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]!.slice(0, 1)}${parts[parts.length - 1]!.slice(0, 1)}`.toUpperCase();
}

export function unitTaskFields(unit: UnitIndexEntry): UnitTaskFields {
  const display = unitDisplayId(unit.id);
  return (
    UNIT_TASK_FIELD_FIXTURES[display] ??
    UNIT_TASK_FIELD_FIXTURES[unit.id] ?? {
      due: null,
      dependsOn: null,
      approval: null,
    }
  );
}

export function domainAreaLabel(domain: string | null | undefined): string {
  if (!domain) return "—";
  const key = domain.toLowerCase();
  const labels: Record<string, string> = {
    market: "Market",
    acquire: "Getting customers",
    deliver: "Delivery",
    retain: "Retain",
    enable: "Enable",
    govern: "Govern",
  };
  return labels[key] ?? domain;
}

export function scopeLabel(scope: string): string {
  if (scope === "company") return "Company";
  if (scope === "project") return "This project";
  return scope;
}

/** Build list rows and group them by status (empty groups omitted). */
export function groupUnitsByStatus(
  units: UnitIndexEntry[],
  names?: Map<string, string>,
): UnitStatusGroup[] {
  const rows = units.map((unit) => toUnitListRow(unit, names));
  const byStatus = new Map<string, UnitListRow[]>();
  for (const row of rows) {
    const key = row.status;
    const list = byStatus.get(key) ?? [];
    list.push(row);
    byStatus.set(key, list);
  }
  const groups: UnitStatusGroup[] = [];
  for (const status of UNIT_STATUS_GROUP_ORDER) {
    const list = byStatus.get(status);
    if (!list || list.length === 0) continue;
    groups.push({ status, label: status, units: list });
  }
  for (const [status, list] of byStatus) {
    if ((UNIT_STATUS_GROUP_ORDER as readonly string[]).includes(status)) continue;
    groups.push({ status: status as UnitStatusGroupLabel, label: status, units: list });
  }
  return groups;
}

export function toUnitListRow(unit: UnitIndexEntry, names?: Map<string, string>): UnitListRow {
  return {
    unit,
    displayId: unitDisplayId(unit.id),
    status: normalizeStatus(unit.status),
    typeLabel: typeCodeLabel(unit.type),
    typeEntity: unitTypeEntity(unit.type),
    ownerLabel: unitOwnerLabel(unit, names),
    dateLabel: unitDateLabel(unit),
    changeRequestId: changeRequestForUnit(unit),
  };
}

/** Suggest nearby units for the not-found empty state (same type prefix preferred). */
export function suggestUnitsForMissing(
  missingId: string,
  units: UnitIndexEntry[],
  limit = 2,
): UnitIndexEntry[] {
  const display = unitDisplayId(missingId);
  const typePrefix = display.split("-")[0]?.toUpperCase() ?? "";
  const scored = units
    .map((unit) => {
      const other = unitDisplayId(unit.id);
      let score = 0;
      if (typePrefix && other.startsWith(typePrefix)) score += 2;
      if (unit.project) score += 1;
      return { unit, score };
    })
    .sort((a, b) => b.score - a.score || a.unit.id.localeCompare(b.unit.id));
  return scored.slice(0, limit).map((row) => row.unit);
}

/**
 * Short 'Heard in' quote for unit detail (flag F11).
 * Uses the first prose paragraph of the body — never a full transcript.
 */
export function unitHeardQuote(
  entry: UnitIndexEntry,
  body: string,
  ownerLabel: string,
): { quote: string; meta: string } | null {
  const paragraph =
    body
      .split(/\n+/)
      .map((line) => line.replace(/^#+\s*/, "").trim())
      .find((line) => line.length > 24 && !line.startsWith("|") && !line.startsWith("- ")) ?? "";
  if (!paragraph) return null;
  let quote = paragraph.replace(/\s+/g, " ").trim();
  if (quote.length > 160) quote = `${quote.slice(0, 159).trimEnd()}…`;
  if (!quote.startsWith("“") && !quote.startsWith('"')) quote = `“${quote}”`;
  const meeting = entry.meeting ?? "meeting";
  const when = entry.meetingDate ? unitDateLabel(entry) : null;
  const meta = [`Heard in ${meeting}`, ownerLabel, when].filter(Boolean).join(" · ");
  return { quote, meta };
}

function first(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function normalizeToken(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}
