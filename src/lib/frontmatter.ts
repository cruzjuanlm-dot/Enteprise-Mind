import { parse } from "yaml";

export const TYPE_CODES = ["DEC", "REQ", "ARC", "DS", "BR", "WF", "OQ"] as const;
export type TypeCode = (typeof TYPE_CODES)[number];

export const SCOPES = ["project", "company"] as const;
export type UnitScope = (typeof SCOPES)[number];

export const DOMAINS = ["market", "acquire", "deliver", "retain", "enable", "govern"] as const;
export type UnitDomain = (typeof DOMAINS)[number];

export const UNIT_STATUSES = ["Confirmed", "Proposed", "Rejected", "Superseded", "Unresolved"] as const;
export type UnitStatus = (typeof UNIT_STATUSES)[number];

export const CORE_REQUIRED_FIELDS = [
  "id",
  "type",
  "status",
  "domain",
  "scope",
  "title",
  "owner",
  "meeting",
  "meeting_date",
  "source_id",
  "systems_touched",
  "acceptance_criteria",
  "supersedes",
] as const;

export const UNKNOWN_ALLOWED_STATUSES = ["Proposed", "Unresolved"] as const;
export const UNKNOWN_ALLOWED_FIELDS = ["owner", "systems_touched", "acceptance_criteria"] as const;
export const REMOVED_CORE_FIELDS = [
  "schema_version",
  "form",
  "project",
  "version",
  "entities",
  "dependencies",
  "due",
  "approval",
] as const;

export const SOURCE_ID_PATTERN = /^[0-9a-f]{8}$|^[0-9a-f]{12}$/;

// v1 files used lowercase lifecycle words. Readers map them onto the locked statuses.
export const V1_STATUS_TO_V2: Record<string, UnitStatus> = {
  draft: "Proposed",
  accepted: "Confirmed",
  superseded: "Superseded",
};

export const DOMAIN_ROUTE: Record<UnitDomain, string> = {
  market: "core/value-flow/market/",
  acquire: "core/value-flow/acquire/",
  deliver: "core/value-flow/deliver/",
  retain: "core/value-flow/retain/",
  enable: "core/enable/",
  govern: "core/govern/",
};

export function asDomain(value: unknown): UnitDomain | null {
  return typeof value === "string" && (DOMAINS as readonly string[]).includes(value) ? (value as UnitDomain) : null;
}

export function asOptionalString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function asStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean);
}

export function isUnknownToken(value: unknown): boolean {
  return value === "unknown";
}

export function statusAllowsUnknown(status: unknown): boolean {
  return typeof status === "string" && (UNKNOWN_ALLOWED_STATUSES as readonly string[]).includes(status);
}

export const TYPE_LABEL: Record<TypeCode, string> = {
  DEC: "Decision",
  REQ: "Requirement",
  ARC: "Architecture",
  DS: "Data Source",
  BR: "Business rule",
  WF: "Workflow",
  OQ: "Open question",
};

export const TYPE_BLURB: Record<TypeCode, string> = {
  DEC: "A choice that governs later work.",
  REQ: "A requirement the work must meet.",
  ARC: "How systems are split and how they connect.",
  DS: "A schema, endpoint, environment, or other data source.",
  BR: "A rule the work follows.",
  WF: "An SOP, training, or workflow how-to.",
  OQ: "A question that is not settled.",
};

// A v1 file may still use a three-digit sequence. Core ids use exactly two digits.
const UNIT_ID = /^([a-z0-9]+(?:-[a-z0-9]+)*)-([a-z0-9]+)-(DEC|REQ|ARC|DS|BR|WF|OQ)-(\d{2}|\d{3})$/;
const V1_SEQ = /^(.*)-(DEC|REQ|ARC|DS|BR|WF|OQ)-(\d{3})$/;

export function isTypeCode(value: unknown): value is TypeCode {
  return typeof value === "string" && (TYPE_CODES as readonly string[]).includes(value);
}

export function migrateUnitId(id: string): string {
  const match = V1_SEQ.exec(id);
  if (!match) return id;
  const seq = Number(match[3]);
  if (!Number.isInteger(seq) || seq < 1 || seq > 99) return id;
  return `${match[1]}-${match[2]}-${String(seq).padStart(2, "0")}`;
}

export function migrateUnitFrontmatter(input: Record<string, unknown>): Record<string, unknown> {
  const data: Record<string, unknown> = { ...input };
  if (typeof data.id === "string") data.id = migrateUnitId(data.id);
  if (typeof data.supersedes === "string") data.supersedes = migrateUnitId(data.supersedes);
  if (typeof data.status === "string" && data.status in V1_STATUS_TO_V2) {
    data.status = V1_STATUS_TO_V2[data.status];
  }
  if (typeof data.source_id === "string") {
    data.source_id = data.source_id.replace(/^source\./, "");
  }
  for (const field of REMOVED_CORE_FIELDS) delete data[field];
  return data;
}

export function parseFrontmatter(markdown: string): { data: Record<string, unknown>; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(markdown);
  if (!match) throw new Error("Missing YAML frontmatter.");
  const data = parse(match[1]);
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Frontmatter must be a mapping.");
  }
  return { data: data as Record<string, unknown>, body: match[2].replace(/^\n/, "") };
}

export function readUnitFrontmatter(markdown: string): { data: Record<string, unknown>; body: string } {
  const parsed = parseFrontmatter(markdown);
  return { data: migrateUnitFrontmatter(parsed.data), body: parsed.body };
}

export function asStrings(value: unknown, label: string): string[] {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new Error(`${label} must be a list of strings.`);
  }
  return value;
}

export function projectSlug(projectId: string): string {
  if (!/^project\.[a-z0-9]+(?:-[a-z0-9]+)*$/.test(projectId)) {
    throw new Error(`Project id ${projectId} is not a catalog project id.`);
  }
  return projectId.slice("project.".length);
}

export function projectIdFromSlug(slug: string): string {
  return `project.${slug}`;
}

export function unitRelativePath(projectId: string, id: string): string {
  return `projects/${projectSlug(projectId)}/units/${id}.md`;
}

export function parseUnitId(id: string): { projectSlug: string; sourceShort: string; type: TypeCode; seq: string } | null {
  const match = UNIT_ID.exec(id);
  if (!match) return null;
  return {
    projectSlug: match[1],
    sourceShort: match[2],
    type: match[3] as TypeCode,
    seq: match[4],
  };
}

export function nextUnitId(existingIds: Iterable<string>, projectId: string, sourceShort: string, type: TypeCode): string {
  if (!/^[a-z0-9]+$/.test(sourceShort)) throw new Error("Source short must be lowercase letters and digits.");
  const prefix = `${projectSlug(projectId)}-${sourceShort}-${type}-`;
  let max = 0;
  for (const id of existingIds) {
    if (!id.startsWith(prefix)) continue;
    const seq = Number(id.slice(prefix.length));
    if (Number.isInteger(seq) && seq > max) max = seq;
  }
  if (max >= 99) throw new Error(`Sequence numbers stop at 99 for ${prefix.slice(0, -1)}.`);
  return `${prefix}${String(max + 1).padStart(2, "0")}`;
}

export function coreFieldOrder(data: Record<string, unknown>): string[] {
  return Object.keys(data).filter((key) => (CORE_REQUIRED_FIELDS as readonly string[]).includes(key));
}

export function coreFieldOrderError(data: Record<string, unknown>): string | null {
  const actual = coreFieldOrder(data);
  const expected = [...CORE_REQUIRED_FIELDS].filter((field) => field in data);
  if (actual.length !== expected.length) return "Core fields must appear in the locked order.";
  for (let index = 0; index < expected.length; index += 1) {
    if (actual[index] !== expected[index]) {
      return `Core fields must appear in this order: ${CORE_REQUIRED_FIELDS.join(", ")}.`;
    }
  }
  return null;
}
