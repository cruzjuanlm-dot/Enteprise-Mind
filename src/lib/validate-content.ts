import Ajv, { type AnySchemaObject, type ErrorObject, type ValidateFunction } from "ajv/dist/2020";
import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import { deniedTerms } from "./denylist";
import {
  asDomain,
  asOptionalString,
  asStringList,
  coreFieldOrderError,
  isUnknownToken,
  migrateUnitFrontmatter,
  migrateUnitId,
  parseFrontmatter,
  parseUnitId,
  projectIdFromSlug,
  statusAllowsUnknown,
} from "./frontmatter";
import { loadSchemaLayers, type LoadedLayers } from "./schema-layers";
import {
  appendOnlyWorkingTree,
  ledgerMismatchMessages,
  readLedgerText,
  sequenceGapMessages,
} from "./knowledge-checks";
import { ENTITY_TYPES, entityTypeFromId, ID_PREFIX, type EntityType } from "./ontology";
import { renderRoutingIndex, type UnitIndexEntry } from "./unit-index";

export type Issue = { file: string; message: string };

const SPEAKER_TURN = /^(?:[A-Z][a-z]+(?:[ \t]+[A-Z][a-z]+){0,3}):[ \t]+\S/gm;
const TRANSCRIPT_MARK = /(?:^|\n)(?:WEBVTT\b|<v(?:\.[^>\s]+)?[ \t]+[^>\n]+>|\d{2}:\d{2}:\d{2}\.\d{3}[ \t]+-->)/;

export function containsTranscript(text: string): boolean {
  if (TRANSCRIPT_MARK.test(text)) return true;
  const turns = text.match(SPEAKER_TURN);
  return (turns?.length ?? 0) >= 2;
}

const REF_PREFIX: Record<string, string> = {
  system_id: "system.",
  data_source_id: "data-source.",
  from_system_id: "system.",
  to_system_id: "system.",
  project_id: "project.",
  actor_role_id: "person-role.",
  requirement_id: "requirement.",
  owner_role_id: "person-role.",
};

const TEXT_EXTENSIONS = new Set([".md", ".json", ".yaml", ".yml", ".sql", ".ts", ".tsx", ".css", ".mjs"]);
const DENYLIST_SKIP = new Set([path.normalize("src/lib/denylist.ts")]);
const DENYLIST_ROOTS = [
  "projects",
  "comps",
  "ontology",
  "core",
  "_control",
  "src",
  "README.md",
  "INDEX.md",
  "supabase/seed_entities.sql",
  "supabase/seed_meetings.sql",
  "supabase/migrations/20261123120000_entities.sql",
  "supabase/migrations/20261124120000_meetings.sql",
  "supabase/migrations/20261125120000_admin_tokens.sql",
  "supabase/seed_admin.sql",
];

type Edge = { type: string; from: string; to: string };

export function validateRepository(
  root: string,
  options: { contentRoot?: string; requireContent?: boolean } = {},
): Issue[] {
  const issues: Issue[] = [];
  const contentRoot = options.contentRoot ?? root;
  const checkContent = fs.existsSync(path.join(contentRoot, "projects")) || options.requireContent === true;
  const ajv = new Ajv({ allErrors: true, strict: false });
  const layers = loadSchemaLayers(root);
  const compSchema = readJson(root, "ontology/schemas/comp.schema.json", issues);
  const entities = readJson(root, "ontology/seed/entities.json", issues);
  const relationships = readJson(root, "ontology/seed/relationships.json", issues);
  const catalog = readYaml(root, "ontology/relationships.yaml", issues);
  const validateUnit = layers.validateCore;
  const validateComp = compile(ajv, compSchema);
  const schemas = loadEntitySchemas(root, ajv, issues);

  const entityIds = new Set<string>();
  const countByType = new Map<string, number>();
  if (Array.isArray(entities)) {
    entities.forEach((entity, index) => {
      const file = `ontology/seed/entities.json#/${index}`;
      if (!isRecord(entity)) {
        issues.push({ file, message: "Entity seed must be an object." });
        return;
      }
      const type = entity.type;
      if (typeof type !== "string" || !schemas.has(type)) {
        issues.push({ file, message: `Entity type ${String(type)} has no schema.` });
        return;
      }
      const validate = schemas.get(type);
      if (validate && !validate(entity)) {
        for (const error of validate.errors ?? []) issues.push({ file, message: formatAjv(error) });
      }
      if (typeof entity.id === "string") {
        if (entityIds.has(entity.id)) issues.push({ file, message: `Duplicate entity id ${entity.id}.` });
        entityIds.add(entity.id);
        const prefix = ID_PREFIX[type as EntityType];
        if (prefix && !entity.id.startsWith(`${prefix}.`)) {
          issues.push({ file, message: `Id ${entity.id} must start with ${prefix}.` });
        }
      }
      countByType.set(type, (countByType.get(type) ?? 0) + 1);
    });
    entities.forEach((entity, index) => {
      if (!isRecord(entity)) return;
      for (const [field, prefix] of Object.entries(REF_PREFIX)) {
        if (!(field in entity)) continue;
        const value = entity[field];
        const file = `ontology/seed/entities.json#/${index}`;
        if (typeof value !== "string" || !value.startsWith(prefix)) {
          issues.push({ file, message: `${field} must be an id starting with ${prefix}.` });
        } else if (!entityIds.has(value)) {
          issues.push({ file, message: `${field} ${value} does not match a seed entity.` });
        }
      }
    });
  } else if (entities !== null) {
    issues.push({ file: "ontology/seed/entities.json", message: "Seed entities must be an array." });
  }

  for (const type of ENTITY_TYPES) {
    if ((countByType.get(type) ?? 0) < 1) {
      issues.push({ file: "ontology/seed/entities.json", message: `No seed entity for ${type}.` });
    }
  }

  const edges = parseEdges(catalog, issues);
  const relationshipIds = new Set<string>();
  if (Array.isArray(relationships)) {
    relationships.forEach((relationship, index) => {
      const file = `ontology/seed/relationships.json#/${index}`;
      if (!isRecord(relationship)) {
        issues.push({ file, message: "Relationship seed must be an object." });
        return;
      }
      const { id, type, from, to } = relationship;
      if (typeof id !== "string" || typeof type !== "string" || typeof from !== "string" || typeof to !== "string") {
        issues.push({ file, message: "Relationship needs id, type, from, and to strings." });
        return;
      }
      if (relationshipIds.has(id)) issues.push({ file, message: `Duplicate relationship id ${id}.` });
      relationshipIds.add(id);
      if (!entityIds.has(from)) issues.push({ file, message: `Unknown entity id ${from}.` });
      if (!entityIds.has(to)) issues.push({ file, message: `Unknown entity id ${to}.` });
      const edge = edges.get(type);
      if (!edge) {
        issues.push({ file, message: `Relationship type ${type} is not declared in relationships.yaml.` });
        return;
      }
      const fromType = entityTypeFromId(from);
      const toType = entityTypeFromId(to);
      if (fromType !== edge.from || toType !== edge.to) {
        issues.push({
          file,
          message: `${type} must run from ${edge.from} to ${edge.to}, not ${fromType ?? "unknown"} to ${toType ?? "unknown"}.`,
        });
      }
    });
  } else if (relationships !== null) {
    issues.push({ file: "ontology/seed/relationships.json", message: "Seed relationships must be an array." });
  }

  const unitIds = new Set<string>();
  const parsedUnits: { file: string; data: Record<string, unknown> }[] = [];
  const indexEntries: UnitIndexEntry[] = [];
  const unitFiles = checkContent ? walkUnits(contentRoot, issues) : [];
  for (const file of unitFiles) {
    const markdown = fs.readFileSync(path.join(contentRoot, file), "utf8");
    if (frontmatterCount(markdown) !== 1) {
      issues.push({ file, message: "A file must contain one unit." });
    }
    const data = readUnitData(contentRoot, file, validateUnit, layers, issues);
    if (!data) continue;
    const id = typeof data.id === "string" ? data.id : "";
    const parsedId = id ? parseUnitId(id) : null;
    if (id && !parsedId) issues.push({ file, message: "Unit id must end with a type code and a two-digit sequence." });
    const onDiskId = path.posix.basename(file, ".md");
    if (id && onDiskId !== id && migrateUnitId(onDiskId) !== id) {
      issues.push({ file, message: `Filename must be ${id}.md.` });
    }
    if (parsedId && data.type !== parsedId.type) {
      issues.push({ file, message: `Type ${String(data.type)} must match the type code in the id.` });
    }
    if (parsedId) {
      const expected = `projects/${parsedId.projectSlug}/units/${id}.md`;
      const legacy = `projects/${parsedId.projectSlug}/units/${onDiskId}.md`;
      if (file !== expected && !(onDiskId !== id && file === legacy && migrateUnitId(onDiskId) === id)) {
        issues.push({ file, message: `Path must stay ${expected}.` });
      }
    }
    if (id) {
      if (unitIds.has(id)) issues.push({ file, message: `Duplicate unit id ${id}.` });
      unitIds.add(id);
    }
    const orderError = coreFieldOrderError(data);
    if (orderError) issues.push({ file, message: orderError });
    if (typeof data.owner === "string" && !isUnknownToken(data.owner)) {
      if (!ontologyEntityId(data.owner)) {
        issues.push({ file, message: `Owner ${data.owner} does not resolve against ontology/entities/.` });
      } else if (!entityIds.has(data.owner)) {
        issues.push({ file, message: `Unknown owner ${data.owner}.` });
      }
    } else if (isUnknownToken(data.owner) && !statusAllowsUnknown(data.status)) {
      issues.push({ file, message: "owner may be unknown only when status is Proposed or Unresolved." });
    }
    if (isUnknownToken(data.systems_touched)) {
      if (!statusAllowsUnknown(data.status)) {
        issues.push({ file, message: "systems_touched may be unknown only when status is Proposed or Unresolved." });
      }
    } else if (Array.isArray(data.systems_touched)) {
      for (const systemId of data.systems_touched) {
        if (typeof systemId !== "string" || !ontologyEntityId(systemId)) {
          issues.push({ file, message: `systems_touched ${String(systemId)} does not resolve against ontology/entities/.` });
        } else if (!entityIds.has(systemId)) {
          issues.push({ file, message: `Unknown system ${systemId}.` });
        }
      }
    }
    if (isUnknownToken(data.acceptance_criteria) && !statusAllowsUnknown(data.status)) {
      issues.push({ file, message: "acceptance_criteria may be unknown only when status is Proposed or Unresolved." });
    }
    if (containsTranscript(markdown)) {
      issues.push({ file, message: "Transcript text is not kept in the repository." });
    }
    parsedUnits.push({ file, data });
    if (parsedId && typeof data.title === "string" && typeof data.source_id === "string") {
      const systems = isUnknownToken(data.systems_touched) ? [] : asStringList(data.systems_touched);
      indexEntries.push({
        id,
        title: data.title,
        type: parsedId.type,
        scope: data.scope === "company" ? "company" : "project",
        project: projectIdFromSlug(parsedId.projectSlug),
        sourceId: data.source_id,
        status: String(data.status),
        owner: String(data.owner),
        entities: systems,
        supersedes: typeof data.supersedes === "string" ? data.supersedes : null,
        path: file,
        domain: asDomain(data.domain),
        subType: asOptionalString(data.sub_type),
        meeting: asOptionalString(data.meeting),
        meetingDate: asOptionalString(data.meeting_date),
        systemsTouched: systems,
        acceptanceCriteria: isUnknownToken(data.acceptance_criteria)
          ? "unknown"
          : asStringList(data.acceptance_criteria),
      });
    }
  }

  const sequences = new Map<string, { file: string; seq: number }[]>();
  for (const unit of parsedUnits) {
    const id = typeof unit.data.id === "string" ? unit.data.id : "";
    const parsed = id ? parseUnitId(id) : null;
    if (!parsed || parsed.seq.length !== 2) continue;
    const sourceId = typeof unit.data.source_id === "string" ? unit.data.source_id : parsed.sourceShort;
    const key = `${parsed.projectSlug}-${sourceId}-${parsed.type}`;
    const group = sequences.get(key) ?? [];
    group.push({ file: unit.file, seq: Number(parsed.seq) });
    sequences.set(key, group);
  }
  for (const [key, group] of sequences) {
    const seqs = [...new Set(group.map((item) => item.seq))].sort((left, right) => left - right);
    const contiguous = seqs.length > 0 && seqs.every((seq, index) => seq === index + 1);
    if (!contiguous) {
      issues.push({
        file: group[0]?.file ?? key,
        message: `Sequence for ${key} must be contiguous two-digit numbers starting at 01.`,
      });
    }
  }

  for (const unit of parsedUnits) {
    const supersedes = unit.data.supersedes;
    if (typeof supersedes === "string") {
      if (supersedes === unit.data.id) issues.push({ file: unit.file, message: "A unit cannot supersede itself." });
      else if (!unitIds.has(supersedes)) issues.push({ file: unit.file, message: `supersedes unknown unit ${supersedes}.` });
    }
  }

  for (const file of checkContent ? walkComps(contentRoot, issues) : []) {
    const absolute = path.join(contentRoot, file);
    let data: Record<string, unknown> | null = null;
    try {
      data = parseFrontmatter(fs.readFileSync(absolute, "utf8")).data;
    } catch (error) {
      issues.push({ file, message: error instanceof Error ? error.message : "Invalid frontmatter." });
    }
    if (!data) continue;
    if (validateComp && !validateComp(data)) {
      for (const error of validateComp.errors ?? []) issues.push({ file, message: formatAjv(error) });
    }
    const id = typeof data.id === "string" ? data.id : "";
    if (id && file !== path.posix.join("comps", id, "COMP.md")) {
      issues.push({ file, message: `Path must be comps/${id}/COMP.md.` });
    }
    if (Array.isArray(data.units)) {
      for (const unitId of data.units) {
        if (typeof unitId !== "string" || !unitIds.has(unitId)) {
          issues.push({ file, message: `Unknown unit id ${String(unitId)}.` });
        }
      }
    }
    if (Array.isArray(data.entities)) {
      for (const entityId of data.entities) {
        if (typeof entityId !== "string" || !entityIds.has(entityId)) {
          issues.push({ file, message: `Unknown entity id ${String(entityId)}.` });
        }
      }
    }
    if (typeof data.owner === "string" && !entityIds.has(data.owner)) {
      issues.push({ file, message: `Unknown owner ${data.owner}.` });
    }
  }

  if (checkContent) {
    const triagePath = path.join(contentRoot, "_control/triage.md");
    if (fs.existsSync(triagePath) && containsTranscript(fs.readFileSync(triagePath, "utf8"))) {
      issues.push({ file: "_control/triage.md", message: "Transcript text is not kept in the repository." });
    }
  }

  const sequenceItems = parsedUnits.flatMap((unit) => {
    const id = typeof unit.data.id === "string" ? unit.data.id : "";
    const parsed = id ? parseUnitId(id) : null;
    if (!parsed) return [];
    const source = typeof unit.data.source_id === "string" ? unit.data.source_id : parsed.sourceShort;
    return [{ project: parsed.projectSlug, source, type: parsed.type, seq: Number(parsed.seq) }];
  });
  for (const message of sequenceGapMessages(sequenceItems)) {
    issues.push({ file: "projects", message });
  }
  const sourceIds = parsedUnits.flatMap((unit) => (typeof unit.data.source_id === "string" ? [unit.data.source_id] : []));
  if (checkContent) {
    for (const message of ledgerMismatchMessages(sourceIds, readLedgerText(contentRoot))) {
      issues.push({ file: "_control/ledgers", message });
    }
    for (const issue of appendOnlyWorkingTree(contentRoot)) issues.push(issue);
    assertRoutingIndex(contentRoot, indexEntries, issues);
  }

  assertSeedSql(root, entityIds, relationshipIds, unitIds, issues);
  assertMigration(root, issues);
  scanDenylist(root, contentRoot, issues);
  return issues.sort((left, right) => left.file.localeCompare(right.file) || left.message.localeCompare(right.message));
}

export function validateUnitFile(
  file: string,
  options: { schema: AnySchemaObject; entityIds: Set<string> },
): Issue[] {
  const issues: Issue[] = [];
  const markdown = fs.readFileSync(file, "utf8");
  for (const term of deniedTerms(markdown)) {
    issues.push({ file, message: `Denied term ${term}.` });
  }
  let data: Record<string, unknown>;
  try {
    data = migrateUnitFrontmatter(parseFrontmatter(markdown).data);
  } catch (error) {
    issues.push({ file, message: error instanceof Error ? error.message : "Invalid frontmatter." });
    return issues;
  }
  const validate = new Ajv({ allErrors: true, strict: false }).compile(options.schema);
  if (!validate(data)) {
    for (const error of validate.errors ?? []) issues.push({ file, message: formatAjv(error) });
  }
  const orderError = coreFieldOrderError(data);
  if (orderError) issues.push({ file, message: orderError });
  if (typeof data.owner === "string" && !isUnknownToken(data.owner)) {
    if (!ontologyEntityId(data.owner)) {
      issues.push({ file, message: `Owner ${data.owner} does not resolve against ontology/entities/.` });
    } else if (!options.entityIds.has(data.owner)) {
      issues.push({ file, message: `Unknown owner ${data.owner}.` });
    }
  } else if (isUnknownToken(data.owner) && !statusAllowsUnknown(data.status)) {
    issues.push({ file, message: "owner may be unknown only when status is Proposed or Unresolved." });
  }
  if (isUnknownToken(data.systems_touched)) {
    if (!statusAllowsUnknown(data.status)) {
      issues.push({ file, message: "systems_touched may be unknown only when status is Proposed or Unresolved." });
    }
  } else if (Array.isArray(data.systems_touched)) {
    for (const systemId of data.systems_touched) {
      if (typeof systemId !== "string" || !ontologyEntityId(systemId)) {
        issues.push({ file, message: `systems_touched ${String(systemId)} does not resolve against ontology/entities/.` });
      } else if (!options.entityIds.has(systemId)) {
        issues.push({ file, message: `Unknown system ${systemId}.` });
      }
    }
  }
  if (isUnknownToken(data.acceptance_criteria) && !statusAllowsUnknown(data.status)) {
    issues.push({ file, message: "acceptance_criteria may be unknown only when status is Proposed or Unresolved." });
  }
  if (containsTranscript(markdown)) {
    issues.push({ file, message: "Transcript text is not kept in the repository." });
  }
  return issues;
}

function ontologyEntityId(id: string): boolean {
  return Object.values(ID_PREFIX).some((prefix) => new RegExp(`^${prefix}\\.[a-z0-9]+(?:-[a-z0-9]+)*$`).test(id));
}

function assertSeedSql(
  root: string,
  entityIds: Set<string>,
  relationshipIds: Set<string>,
  unitIds: Set<string>,
  issues: Issue[],
) {
  const relative = "supabase/seed_entities.sql";
  const absolute = path.join(root, relative);
  if (!fs.existsSync(absolute)) {
    issues.push({ file: relative, message: "Missing entity seed SQL." });
    return;
  }
  const sql = fs.readFileSync(absolute, "utf8");
  for (const id of entityIds) {
    if (!sql.includes(`'${id}'`)) issues.push({ file: relative, message: `Missing seed id ${id}.` });
  }
  for (const id of relationshipIds) {
    if (!sql.includes(`'${id}'`)) issues.push({ file: relative, message: `Missing relationship id ${id}.` });
  }
  for (const id of unitIds) {
    if (!sql.includes(`'${id}'`)) issues.push({ file: relative, message: `Missing unit ref ${id}.` });
  }
  if (/\bcreate table\b[\s\S]*\btranscripts\b/i.test(sql) || /payload_storage_path/.test(sql)) {
    issues.push({ file: relative, message: "Seed SQL must not store transcripts." });
  }
}

function assertMigration(root: string, issues: Issue[]) {
  const relative = "supabase/migrations/20261123120000_entities.sql";
  const absolute = path.join(root, relative);
  if (!fs.existsSync(absolute)) {
    issues.push({ file: relative, message: "Missing entities migration." });
    return;
  }
  const sql = fs.readFileSync(absolute, "utf8");
  if (!/create table flux\.unit_refs/i.test(sql) || !/\brepo_path\b/.test(sql) || !/\bcommit_sha\b/.test(sql)) {
    issues.push({ file: relative, message: "unit_refs must store repo_path and commit_sha." });
  }
  if (!/create table flux\.entity_projects/i.test(sql)) {
    issues.push({ file: relative, message: "Catalog projects must use flux.entity_projects." });
  }
  if (/create table flux\.projects\b/i.test(sql)) {
    issues.push({ file: relative, message: "The entities migration must not create flux.projects." });
  }
  for (const column of ["unit_type", "scope", "project_id", "source_id"]) {
    if (!new RegExp(`\\b${column}\\b`).test(sql)) {
      issues.push({ file: relative, message: `unit_refs must store ${column}.` });
    }
  }
  if (/create table flux\.transcripts/i.test(sql)) {
    issues.push({ file: relative, message: "The entities migration must not store transcripts." });
  }
}

function assertRoutingIndex(root: string, units: UnitIndexEntry[], issues: Issue[]) {
  const relative = "INDEX.md";
  const absolute = path.join(root, relative);
  if (!fs.existsSync(absolute)) {
    issues.push({ file: relative, message: "Missing INDEX.md. Run npm run build-unit-index." });
    return;
  }
  const actual = fs.readFileSync(absolute, "utf8");
  const expected = renderRoutingIndex(units.sort((left, right) => left.id.localeCompare(right.id)));
  if (actual !== expected) {
    issues.push({ file: relative, message: "INDEX.md is stale. Run npm run build-unit-index." });
  }
}

function frontmatterCount(markdown: string): number {
  return markdown.match(/^---\r?\n[\s\S]*?\r?\n---/gm)?.length ?? 0;
}

function scanDenylist(schemaRoot: string, contentRoot: string, issues: Issue[]) {
  const contentNames = new Set(["projects", "comps", "core", "_control", "INDEX.md"]);
  for (const relative of DENYLIST_ROOTS) {
    const root = contentNames.has(relative) ? contentRoot : schemaRoot;
    const absolute = path.join(root, relative);
    if (!fs.existsSync(absolute)) continue;
    const stat = fs.statSync(absolute);
    const files = stat.isDirectory() ? walkTextFiles(absolute, root) : [relative];
    for (const file of files) {
      if (DENYLIST_SKIP.has(path.normalize(file))) continue;
      const text = fs.readFileSync(path.join(root, file), "utf8");
      for (const term of deniedTerms(text)) issues.push({ file, message: `Denied term ${term}.` });
    }
  }
}

function walkTextFiles(directory: string, root: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".next" || entry.name === "index.json") continue;
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walkTextFiles(absolute, root));
    else if (TEXT_EXTENSIONS.has(path.extname(entry.name))) {
      files.push(path.relative(root, absolute).split(path.sep).join("/"));
    }
  }
  return files;
}

function walkUnits(root: string, issues: Issue[]): string[] {
  const projectsRoot = path.join(root, "projects");
  if (!fs.existsSync(projectsRoot)) {
    issues.push({ file: "projects", message: "Missing projects directory." });
    return [];
  }
  const files: string[] = [];
  for (const entry of fs.readdirSync(projectsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (entry.name === "_template") continue;
    const contextFile = `projects/${entry.name}/PROJECT_CONTEXT.md`;
    if (!fs.existsSync(path.join(root, contextFile))) {
      issues.push({ file: contextFile, message: "Missing PROJECT_CONTEXT.md." });
    }
    const unitsDir = path.join(projectsRoot, entry.name, "units");
    const relativeDir = `projects/${entry.name}/units`;
    if (!fs.existsSync(unitsDir)) {
      issues.push({ file: relativeDir, message: "Missing units directory." });
      continue;
    }
    for (const unitFile of fs.readdirSync(unitsDir, { withFileTypes: true })) {
      const relative = `${relativeDir}/${unitFile.name}`;
      if (unitFile.name === ".gitkeep") continue;
      if (!unitFile.isFile() || !unitFile.name.endsWith(".md")) {
        issues.push({ file: relative, message: "A unit file must be one Markdown file." });
        continue;
      }
      files.push(relative);
    }
  }
  return files;
}

function walkComps(root: string, issues: Issue[]): string[] {
  const compsRoot = path.join(root, "comps");
  if (!fs.existsSync(compsRoot)) {
    issues.push({ file: "comps", message: "Missing comps directory." });
    return [];
  }
  const files: string[] = [];
  for (const entry of fs.readdirSync(compsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const relative = path.posix.join("comps", entry.name, "COMP.md");
    if (!fs.existsSync(path.join(root, relative))) {
      issues.push({ file: `comps/${entry.name}`, message: "Missing COMP.md." });
      continue;
    }
    files.push(relative);
  }
  return files;
}

function readUnitData(
  root: string,
  file: string,
  validateUnit: ValidateFunction | null,
  layers: LoadedLayers,
  issues: Issue[],
): Record<string, unknown> | null {
  try {
    const data = migrateUnitFrontmatter(parseFrontmatter(fs.readFileSync(path.join(root, file), "utf8")).data);
    if (data.type === "DES" && !layers.mountedTypes.has("DES")) {
      issues.push({ file, message: "Type DES requires mounted pack des-pack. Validation failed closed." });
    } else if (validateUnit && !validateUnit(data)) {
      for (const error of validateUnit.errors ?? []) issues.push({ file, message: formatAjv(error) });
    }
    return data;
  } catch (error) {
    issues.push({ file, message: error instanceof Error ? error.message : "Invalid frontmatter." });
    return null;
  }
}

function loadEntitySchemas(root: string, ajv: Ajv, issues: Issue[]): Map<string, ValidateFunction> {
  const directory = path.join(root, "ontology/entities");
  const schemas = new Map<string, ValidateFunction>();
  if (!fs.existsSync(directory)) {
    issues.push({ file: "ontology/entities", message: "Missing ontology directory." });
    return schemas;
  }
  for (const name of fs.readdirSync(directory)) {
    const file = `ontology/entities/${name}`;
    if (!name.endsWith(".schema.json")) {
      issues.push({ file, message: "Unexpected file in ontology/entities." });
      continue;
    }
    const type = name.slice(0, -".schema.json".length);
    if (!ENTITY_TYPES.includes(type as EntityType)) {
      issues.push({ file, message: `Unknown entity type ${type}.` });
      continue;
    }
    const schema = readJson(root, file, issues);
    if (!isRecord(schema)) continue;
    checkDeclaration(file, schema, issues);
    schemas.set(type, ajv.compile(schema));
  }
  for (const type of ENTITY_TYPES) {
    if (!schemas.has(type)) issues.push({ file: `ontology/entities/${type}.schema.json`, message: "Missing entity schema." });
  }
  return schemas;
}

function checkDeclaration(file: string, schema: Record<string, unknown>, issues: Issue[]) {
  const source = schema["x-source-of-truth"];
  const mirror = schema["x-mirror-direction"];
  const note = schema["x-mirror-note"];
  if (source !== "git" && source !== "db" && source !== "both") {
    issues.push({ file, message: "x-source-of-truth must be git, db, or both." });
  }
  if (mirror !== "git_to_db" && mirror !== "db_to_git") {
    issues.push({ file, message: "x-mirror-direction must be git_to_db or db_to_git." });
  }
  if (source === "git" && mirror !== "git_to_db") issues.push({ file, message: "A git source mirrors git_to_db." });
  if (source === "db" && mirror !== "db_to_git") issues.push({ file, message: "A db source mirrors db_to_git." });
  if (typeof note !== "string" || note.trim() === "") {
    issues.push({ file, message: "x-mirror-note must explain the one-way mirror." });
  }
}

function parseEdges(catalog: unknown, issues: Issue[]): Map<string, Edge> {
  const edges = new Map<string, Edge>();
  const file = "ontology/relationships.yaml";
  if (!isRecord(catalog)) {
    if (catalog !== null) issues.push({ file, message: "Catalog must be a mapping." });
    return edges;
  }
  if (catalog.source_of_truth !== "db") issues.push({ file, message: "Relationship rows use db as the source of truth." });
  if (catalog.mirror_direction !== "db_to_git") issues.push({ file, message: "Relationship mirror direction must be db_to_git." });
  if (typeof catalog.mirror_note !== "string" || catalog.mirror_note.trim() === "") {
    issues.push({ file, message: "Relationship catalog needs a mirror note." });
  }
  if (!Array.isArray(catalog.edges)) {
    issues.push({ file, message: "edges must be a list." });
    return edges;
  }
  catalog.edges.forEach((edge, index) => {
    if (!isRecord(edge) || typeof edge.type !== "string" || typeof edge.from !== "string" || typeof edge.to !== "string") {
      issues.push({ file, message: `Edge ${index} needs type, from, and to.` });
      return;
    }
    if (typeof edge.description !== "string" || edge.description.trim() === "") {
      issues.push({ file, message: `Edge ${edge.type} needs a description.` });
    }
    if (!ENTITY_TYPES.includes(edge.from as EntityType) || !ENTITY_TYPES.includes(edge.to as EntityType)) {
      issues.push({ file, message: `Edge ${edge.type} must connect known entity types.` });
    }
    if (edges.has(edge.type)) issues.push({ file, message: `Duplicate edge type ${edge.type}.` });
    edges.set(edge.type, { type: edge.type, from: edge.from, to: edge.to });
  });
  return edges;
}

function compile(ajv: Ajv, schema: unknown): ValidateFunction | null {
  if (!isRecord(schema)) return null;
  return ajv.compile(schema);
}

function readJson(root: string, relative: string, issues: Issue[]): unknown {
  const absolute = path.join(root, relative);
  if (!fs.existsSync(absolute)) {
    issues.push({ file: relative, message: "Missing file." });
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(absolute, "utf8")) as unknown;
  } catch (error) {
    issues.push({ file: relative, message: error instanceof Error ? error.message : "Invalid JSON." });
    return null;
  }
}

function readYaml(root: string, relative: string, issues: Issue[]): unknown {
  const absolute = path.join(root, relative);
  if (!fs.existsSync(absolute)) {
    issues.push({ file: relative, message: "Missing file." });
    return null;
  }
  try {
    return parse(fs.readFileSync(absolute, "utf8")) as unknown;
  } catch (error) {
    issues.push({ file: relative, message: error instanceof Error ? error.message : "Invalid YAML." });
    return null;
  }
}

function formatAjv(error: ErrorObject): string {
  const where = error.instancePath || "/";
  return `${where} ${error.message ?? "is invalid"}`.trim();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
