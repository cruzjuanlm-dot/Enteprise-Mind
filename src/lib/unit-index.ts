import fs from "node:fs";
import path from "node:path";
import {
  asDomain,
  asOptionalString,
  asStringList,
  DOMAINS,
  DOMAIN_ROUTE,
  isUnknownToken,
  migrateUnitFrontmatter,
  parseFrontmatter,
  parseUnitId,
  projectIdFromSlug,
  projectSlug,
  TYPE_CODES,
  type TypeCode,
  type UnitDomain,
  type UnitScope,
} from "./frontmatter";

export type UnitIndexEntry = {
  id: string;
  title: string;
  type: TypeCode;
  scope: UnitScope;
  project: string;
  sourceId: string;
  status: string;
  owner: string;
  entities: string[];
  supersedes: string | null;
  path: string;
  domain: UnitDomain | null;
  subType: string | null;
  meeting: string | null;
  meetingDate: string | null;
  systemsTouched: string[];
  acceptanceCriteria: string[] | "unknown";
};

export const UNIT_INDEX_LEDGER = "_control/ledgers/unit-index.json";

const ROUTES: [string, string][] = [
  ["_control/RUN_STATE.md", "Current run state"],
  ["_control/triage.md", "Extracted claims that did not become a unit"],
  ["_control/ledgers/", "Append-only ledgers"],
  ["_control/change-logs/", "Change logs"],
  ["_control/id-migrations/", "Old id to new id maps"],
  ["ontology/entities/", "Entity type declarations"],
  ["ontology/schemas/", "Unit and composition schemas"],
  ["ontology/relationships.yaml", "Legal relationship edges"],
  ["core/value-flow/market/", "Company value flow, market"],
  ["core/value-flow/acquire/", "Company value flow, acquire"],
  ["core/value-flow/deliver/", "Company value flow, deliver"],
  ["core/value-flow/retain/", "Company value flow, retain"],
  ["core/enable/", "Enabling capabilities"],
  ["core/enable/systems/catalog/", "Enabling system, catalog"],
  ["core/enable/systems/architecture/context/", "Architecture context"],
  ["core/enable/systems/architecture/decisions/", "Architecture decisions"],
  ["core/enable/systems/architecture/standards/", "Architecture standards"],
  ["core/enable/systems/delivery/", "Delivery"],
  ["core/enable/systems/operations/", "Operations"],
  ["core/enable/systems/security/", "Security"],
  ["core/enable/systems/platform/", "Platform"],
  ["core/enable/people/", "People"],
  ["core/enable/finance/", "Finance"],
  ["core/enable/legal-risk/", "Legal risk"],
  ["core/govern/", "Governance"],
  ["projects/_template/", "Starter for a new project"],
  ["projects/{id}/units/", "Knowledge units, one file each"],
  ["comps/", "Readings that point at units"],
];

const UNIT_FILE = /^projects\/([a-z0-9-]+)\/units\/[^/]+\.md$/;

export function collectUnits(root: string, overlays?: ReadonlyMap<string, string>): UnitIndexEntry[] {
  const entries: UnitIndexEntry[] = [];
  const seen = new Set<string>();
  const projectsRoot = path.join(root, "projects");
  if (fs.existsSync(projectsRoot)) {
    for (const projectDir of fs.readdirSync(projectsRoot, { withFileTypes: true })) {
      if (!projectDir.isDirectory() || projectDir.name === "_template") continue;
      const unitsDir = path.join(projectsRoot, projectDir.name, "units");
      if (!fs.existsSync(unitsDir)) continue;
      for (const name of fs.readdirSync(unitsDir)) {
        if (!name.endsWith(".md")) continue;
        const absolute = path.join(unitsDir, name);
        if (!fs.statSync(absolute).isFile()) continue;
        const relative = path.posix.join("projects", projectDir.name, "units", name);
        seen.add(relative);
        const markdown = overlays?.get(relative) ?? fs.readFileSync(absolute, "utf8");
        entries.push(entryFromMarkdown(relative, markdown));
      }
    }
  }
  if (overlays) {
    for (const [relative, markdown] of overlays) {
      if (seen.has(relative) || !UNIT_FILE.test(relative) || relative.startsWith("projects/_template/")) continue;
      entries.push(entryFromMarkdown(relative, markdown));
    }
  }
  return entries.sort((left, right) => left.id.localeCompare(right.id) || TYPE_CODES.indexOf(left.type) - TYPE_CODES.indexOf(right.type));
}

function entryFromMarkdown(relative: string, markdown: string): UnitIndexEntry {
  const { data } = parseFrontmatter(markdown);
  const migrated = migrateUnitFrontmatter(data);
  const id = String(migrated.id);
  const parsed = parseUnitId(id);
  const systems = isUnknownToken(migrated.systems_touched) ? [] : asStringList(migrated.systems_touched);
  return {
    id,
    title: String(migrated.title),
    type: (parsed?.type ?? migrated.type) as TypeCode,
    scope: migrated.scope as UnitScope,
    project: parsed ? projectIdFromSlug(parsed.projectSlug) : String(migrated.project ?? ""),
    sourceId: String(migrated.source_id),
    status: String(migrated.status),
    owner: String(migrated.owner),
    entities: systems,
    supersedes: typeof migrated.supersedes === "string" ? migrated.supersedes : null,
    path: relative,
    domain: asDomain(migrated.domain),
    subType: asOptionalString(migrated.sub_type),
    meeting: asOptionalString(migrated.meeting),
    meetingDate: asOptionalString(migrated.meeting_date),
    systemsTouched: systems,
    acceptanceCriteria: isUnknownToken(migrated.acceptance_criteria)
      ? "unknown"
      : asStringList(migrated.acceptance_criteria),
  };
}

export function renderRoutingIndex(units: UnitIndexEntry[]): string {
  const projects = [...new Set(units.map((unit) => unit.project))].sort();
  const lines = [
    "# Index",
    "",
    "Generated by scripts/build-unit-index.ts. Routing only. Do not edit by hand.",
    "",
    "A knowledge unit stays in `projects/{id}/units/`. Company scope is `scope: company` plus `domain` in the file. The file does not move.",
    "",
    "| Route | What belongs here |",
    "| --- | --- |",
    ...ROUTES.map(([route, what]) => `| \`${route}\` | ${what} |`),
    "",
    "## Project routes",
    "",
    ...(projects.length === 0
      ? ["No project units yet.", ""]
      : projects.flatMap((projectId) => [`- \`projects/${projectSlug(projectId)}/units/\` — ${projectId}`, ""])),
    "## Company routes",
    "",
    "Company-scoped units stay in the project file. `domain` projects them onto a core route.",
    "",
    ...DOMAINS.flatMap((domain) => {
      const routed = units.filter((unit) => unit.scope === "company" && unit.domain === domain);
      const route = DOMAIN_ROUTE[domain];
      if (routed.length === 0) return [`- \`${route}\` — no company units`, ""];
      return [`- \`${route}\``, ...routed.map((unit) => `  - \`${unit.id}\` → \`${unit.path}\``), ""];
    }),
    "## Unit routes",
    "",
    ...(units.length === 0 ? ["No units yet."] : units.map((unit) => `- \`${unit.id}\` → \`${unit.path}\``)),
    "",
  ];
  return lines.join("\n");
}

export function unitIndexDocuments(units: UnitIndexEntry[]): { markdown: string; ledger: string } {
  return {
    markdown: renderRoutingIndex(units),
    ledger: `${JSON.stringify({ note: "Generated by scripts/build-unit-index.ts. Do not edit by hand.", units }, null, 2)}\n`,
  };
}

export function writeUnitIndex(root: string): UnitIndexEntry[] {
  const units = collectUnits(root);
  const documents = unitIndexDocuments(units);
  const ledger = path.join(root, UNIT_INDEX_LEDGER);
  fs.mkdirSync(path.dirname(ledger), { recursive: true });
  fs.writeFileSync(ledger, documents.ledger);
  fs.writeFileSync(path.join(root, "INDEX.md"), documents.markdown);
  return units;
}

export function readUnitIndex(root = process.cwd()): UnitIndexEntry[] {
  const file = path.join(root, UNIT_INDEX_LEDGER);
  if (!fs.existsSync(file)) {
    throw new Error(`${UNIT_INDEX_LEDGER} is missing. Run npm run build-unit-index.`);
  }
  const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as { units: UnitIndexEntry[] };
  return parsed.units;
}
