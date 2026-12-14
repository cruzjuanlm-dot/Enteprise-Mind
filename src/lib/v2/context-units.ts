import { DOMAINS, TYPE_CODES, TYPE_LABEL, UNIT_STATUSES, type TypeCode, type UnitDomain } from "@/lib/frontmatter";
import type { UnitIndexEntry } from "@/lib/unit-index";

/** Filter chips include DES (des-pack) even though core TYPE_CODES omit it. */
export const UNIT_FILTER_TYPES = [...TYPE_CODES, "DES"] as const;
export type UnitFilterType = (typeof UNIT_FILTER_TYPES)[number];

export const UNIT_TYPE_LABEL: Record<UnitFilterType, string> = {
  ...TYPE_LABEL,
  DES: "Design specification",
};

export type UnitListFilters = {
  type?: string | null;
  status?: string | null;
  domain?: string | null;
  project?: string | null;
  q?: string | null;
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

function first(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function normalizeToken(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}
