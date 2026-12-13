import Ajv, { type AnySchemaObject, type ErrorObject, type ValidateFunction } from "ajv/dist/2020";
import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import {
  CORE_REQUIRED_FIELDS,
  coreFieldOrderError,
  isUnknownToken,
  migrateUnitFrontmatter,
  parseFrontmatter,
  REMOVED_CORE_FIELDS,
  SOURCE_ID_PATTERN,
  statusAllowsUnknown,
} from "./frontmatter";
import { ID_PREFIX } from "./ontology";

export const CORE_SCHEMA_PATH = "ontology/schemas/core/unit.schema.json";
export const CORE_SCHEMA_POINTER = "ontology/schemas/core/unit.schema.yaml";
export const DES_SCHEMA_PATH = "ontology/schemas/extensions/des.schema.yaml";
export const COMPAT_SCHEMA_PATH = "ontology/schemas/unit.schema.json";

export const CORE_TYPES = ["DEC", "REQ", "ARC", "DS", "BR", "WF", "OQ"] as const;
export const CORE_STATUSES = ["Confirmed", "Proposed", "Rejected", "Superseded", "Unresolved"] as const;
export const DES_SUB_TYPES = [
  "ui-screen",
  "ui-component",
  "product-spec",
  "brand-asset",
  "dashboard-artifact",
  "org-design",
] as const;
export const UI_SUB_TYPES = ["ui-screen", "ui-component"] as const;

export const DES_DOMAIN_ROUTING: Record<(typeof DES_SUB_TYPES)[number], readonly string[]> = {
  "ui-screen": ["deliver", "enable"],
  "ui-component": ["deliver", "enable"],
  "product-spec": ["deliver", "acquire", "market"],
  "brand-asset": ["market", "acquire"],
  "dashboard-artifact": ["deliver", "retain", "govern"],
  "org-design": ["enable", "govern"],
};

const CORE_EXTENDS = new Set([
  "core/unit.schema.yaml",
  "ontology/schemas/core/unit.schema.yaml",
  "ontology/schemas/core/unit.schema.json",
]);

const PACK_ID = /^([a-z0-9]+(?:-[a-z0-9]+)*)@(\d+\.\d+\.\d+)$/;

export class SchemaLoadError extends Error {
  readonly file: string;

  constructor(file: string, message: string) {
    super(message);
    this.name = "SchemaLoadError";
    this.file = file;
  }
}

export type LayerIssue = { file: string; message: string };

export type LoadedExtension = {
  pack: string;
  file: string;
  typeCode: string;
  subTypes: string[];
  routing: Record<string, string[]>;
  validate: ValidateFunction;
};

export type LoadedLayers = {
  coreSchema: AnySchemaObject;
  validateCore: ValidateFunction;
  extensions: LoadedExtension[];
  mountedTypes: Set<string>;
  requireEntityResolution: boolean;
  enforceSequenceContiguity: boolean;
};

type FluxPack = { pack: string; schema: string };

type FluxFile = {
  schema_layers?: { core?: unknown; extensions?: unknown };
  validation_rules?: {
    allow_extension_override_core?: unknown;
    enforce_sequence_contiguity?: unknown;
    require_entity_resolution?: unknown;
    des_domain_routing?: unknown;
  };
};

export function loadSchemaLayers(repoRoot: string, options?: { fluxPath?: string | null }): LoadedLayers {
  const coreSchema = readCoreSchema(repoRoot);
  assertCoreContract(coreSchema);
  assertShippedExtensions(repoRoot, coreSchema);

  const fluxPath = resolveFluxPath(repoRoot, options?.fluxPath);
  if (!fluxPath) {
    return {
      coreSchema,
      validateCore: compileSchema(coreSchema),
      extensions: [],
      mountedTypes: new Set(),
      requireEntityResolution: true,
      enforceSequenceContiguity: true,
    };
  }

  const flux = readFlux(fluxPath);
  assertValidationRules(fluxPath, flux);
  const packs = readPacks(fluxPath, flux);
  const extensions = packs.map((pack) => loadPack(repoRoot, fluxPath, flux, pack, coreSchema));
  const mountedTypes = new Set(extensions.map((extension) => extension.typeCode));
  return {
    coreSchema,
    validateCore: compileSchema(coreSchema),
    extensions,
    mountedTypes,
    requireEntityResolution: flux.validation_rules?.require_entity_resolution !== false,
    enforceSequenceContiguity: flux.validation_rules?.enforce_sequence_contiguity !== false,
  };
}

export function validateLayeredUnits(input: {
  repoRoot: string;
  fluxPath: string;
  files: { file: string; markdown: string }[];
  entityIds: Set<string>;
  knownUnitIds?: Set<string>;
}): LayerIssue[] {
  const layers = loadSchemaLayers(input.repoRoot, { fluxPath: input.fluxPath });
  const issues: LayerIssue[] = [];
  const parsed: { file: string; data: Record<string, unknown> }[] = [];
  for (const entry of input.files) {
    let data: Record<string, unknown>;
    try {
      data = migrateUnitFrontmatter(parseFrontmatter(entry.markdown).data);
    } catch (error) {
      issues.push({ file: entry.file, message: error instanceof Error ? error.message : "Invalid frontmatter." });
      continue;
    }
    parsed.push({ file: entry.file, data });
  }
  const unitIds = new Set(input.knownUnitIds ?? []);
  for (const unit of parsed) {
    if (typeof unit.data.id === "string") unitIds.add(unit.data.id);
  }
  for (const unit of parsed) {
    issues.push(...validateOneUnit(unit.file, unit.data, layers, input.entityIds, unitIds));
  }
  if (layers.enforceSequenceContiguity) {
    issues.push(...sequenceIssues(parsed, layers.mountedTypes));
  }
  return issues.sort((left, right) => left.file.localeCompare(right.file) || left.message.localeCompare(right.message));
}

function validateOneUnit(
  file: string,
  data: Record<string, unknown>,
  layers: LoadedLayers,
  entityIds: Set<string>,
  knownUnitIds?: Set<string>,
): LayerIssue[] {
  const issues: LayerIssue[] = [];
  const type = typeof data.type === "string" ? data.type : "";
  const extension = layers.extensions.find((item) => item.typeCode === type);
  if (type === "DES" && !extension) {
    issues.push({ file, message: "Type DES requires mounted pack des-pack. Validation failed closed." });
    return issues;
  }
  const validator = extension?.validate ?? layers.validateCore;
  if (!validator(data)) {
    for (const error of validator.errors ?? []) issues.push({ file, message: formatAjv(error) });
  }
  const orderError = coreFieldOrderError(data);
  if (orderError) issues.push({ file, message: orderError });
  issues.push(...unknownFieldIssues(file, data));
  issues.push(...resolveEntityFields(file, data, layers.requireEntityResolution, entityIds));
  issues.push(...supersedesIssues(file, data, knownUnitIds));
  const id = typeof data.id === "string" ? data.id : "";
  const base = path.posix.basename(file);
  if (id && base.endsWith(".md") && base !== `${id}.md`) {
    issues.push({ file, message: `Filename must be ${id}.md.` });
  }
  if (!extension) return issues;

  const subType = typeof data.sub_type === "string" ? data.sub_type : "";
  if (!extension.subTypes.includes(subType)) {
    issues.push({
      file,
      message: `unknown sub_type ${subType || "(missing)"}. Allowed sub_types: ${extension.subTypes.join(", ")}.`,
    });
  } else {
    const allowed = extension.routing[subType] ?? [];
    const domain = typeof data.domain === "string" ? data.domain : "";
    if (!domain || !allowed.includes(domain)) {
      issues.push({
        file,
        message: `domain ${domain || "(missing)"} is not allowed for sub_type ${subType}. Allowed domains: ${allowed.join(", ")}.`,
      });
    }
  }
  if (UI_SUB_TYPES.includes(subType as (typeof UI_SUB_TYPES)[number]) && !hasUiContract(data)) {
    issues.push({
      file,
      message: `sub_type ${subType} requires ui_constraints or testable acceptance_criteria.`,
    });
  }
  issues.push(...relatedRefIssues(file, data, knownUnitIds));
  return issues;
}

function unknownFieldIssues(file: string, data: Record<string, unknown>): LayerIssue[] {
  if (statusAllowsUnknown(data.status)) return [];
  const issues: LayerIssue[] = [];
  if (isUnknownToken(data.owner)) {
    issues.push({ file, message: "owner may be unknown only when status is Proposed or Unresolved." });
  }
  if (isUnknownToken(data.systems_touched)) {
    issues.push({ file, message: "systems_touched may be unknown only when status is Proposed or Unresolved." });
  }
  if (isUnknownToken(data.acceptance_criteria)) {
    issues.push({ file, message: "acceptance_criteria may be unknown only when status is Proposed or Unresolved." });
  }
  return issues;
}

function resolveEntityFields(
  file: string,
  data: Record<string, unknown>,
  requireResolution: boolean,
  entityIds: Set<string>,
): LayerIssue[] {
  const issues: LayerIssue[] = [];
  if (typeof data.owner === "string" && !isUnknownToken(data.owner)) {
    if (!ontologyEntityId(data.owner)) {
      issues.push({ file, message: `Owner ${data.owner} does not resolve against ontology/entities/.` });
    } else if (requireResolution && !entityIds.has(data.owner)) {
      issues.push({ file, message: `Unknown owner ${data.owner}.` });
    }
  }
  if (Array.isArray(data.systems_touched)) {
    for (const systemId of data.systems_touched) {
      if (typeof systemId !== "string" || !ontologyEntityId(systemId)) {
        issues.push({ file, message: `systems_touched ${String(systemId)} does not resolve against ontology/entities/.` });
      } else if (requireResolution && !entityIds.has(systemId)) {
        issues.push({ file, message: `Unknown system ${systemId}.` });
      }
    }
  }
  return issues;
}

function supersedesIssues(file: string, data: Record<string, unknown>, knownUnitIds?: Set<string>): LayerIssue[] {
  const supersedes = data.supersedes;
  if (typeof supersedes !== "string") return [];
  if (supersedes === data.id) return [{ file, message: "A unit cannot supersede itself." }];
  const known = knownUnitIds ?? new Set<string>();
  if (!known.has(supersedes)) return [{ file, message: `supersedes unknown unit ${supersedes}.` }];
  return [];
}

function relatedRefIssues(file: string, data: Record<string, unknown>, knownUnitIds?: Set<string>): LayerIssue[] {
  const issues: LayerIssue[] = [];
  const decisions = data.related_decisions;
  if (Array.isArray(decisions)) {
    for (const ref of decisions) {
      if (typeof ref !== "string" || !/-(DEC)-[0-9]{2}$/.test(ref)) {
        issues.push({ file, message: `related_decisions must be DEC unit ids, not ${String(ref)}.` });
      } else if (knownUnitIds && !knownUnitIds.has(ref)) {
        issues.push({ file, message: `related_decisions unknown unit ${ref}.` });
      }
    }
  }
  const workflows = data.related_workflows;
  if (Array.isArray(workflows)) {
    for (const ref of workflows) {
      if (typeof ref !== "string" || !/-(WF)-[0-9]{2}$/.test(ref)) {
        issues.push({ file, message: `related_workflows must be WF unit ids, not ${String(ref)}.` });
      } else if (knownUnitIds && !knownUnitIds.has(ref)) {
        issues.push({ file, message: `related_workflows unknown unit ${ref}.` });
      }
    }
  }
  return issues;
}

function ontologyEntityId(id: string): boolean {
  return Object.values(ID_PREFIX).some((prefix) => new RegExp(`^${prefix}\\.[a-z0-9]+(?:-[a-z0-9]+)*$`).test(id));
}

function hasUiContract(data: Record<string, unknown>): boolean {
  if (isRecord(data.ui_constraints) && Object.keys(data.ui_constraints).length > 0) return true;
  const criteria = data.acceptance_criteria;
  if (typeof criteria === "string") {
    const trimmed = criteria.trim();
    return trimmed.length > 0 && trimmed.toLowerCase() !== "unknown";
  }
  return Array.isArray(criteria) && criteria.some((item) => typeof item === "string" && item.trim() && item.trim().toLowerCase() !== "unknown");
}

function sequenceIssues(
  units: { file: string; data: Record<string, unknown> }[],
  mountedTypes: Set<string>,
): LayerIssue[] {
  const issues: LayerIssue[] = [];
  const sequences = new Map<string, { file: string; seq: number }[]>();
  for (const unit of units) {
    const id = typeof unit.data.id === "string" ? unit.data.id : "";
    const parsed = parseLayeredId(id, mountedTypes);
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
  return issues;
}

function parseLayeredId(
  id: string,
  mountedTypes: Set<string>,
): { projectSlug: string; sourceShort: string; type: string; seq: string } | null {
  const match = /^([a-z0-9]+(?:-[a-z0-9]+)*)-([a-z0-9]+)-([A-Z]{2,3})-(\d{2})$/.exec(id);
  if (!match) return null;
  const type = match[3];
  if (!(CORE_TYPES as readonly string[]).includes(type) && !mountedTypes.has(type)) return null;
  return { projectSlug: match[1], sourceShort: match[2], type, seq: match[4] };
}

function assertShippedExtensions(repoRoot: string, coreSchema: AnySchemaObject): void {
  const absolute = path.join(repoRoot, DES_SCHEMA_PATH);
  if (!fs.existsSync(absolute)) {
    throw new SchemaLoadError(DES_SCHEMA_PATH, "Missing des-pack schema. Validation halted.");
  }
  const directory = path.join(repoRoot, "ontology/schemas/extensions");
  for (const name of fs.readdirSync(directory)) {
    if (!name.endsWith(".schema.yaml") && !name.endsWith(".schema.yml")) continue;
    const relative = `ontology/schemas/extensions/${name}`;
    const document = readYamlFile(relative, path.join(repoRoot, relative));
    assertExtensionDoesNotOverrideCore(relative, coreSchema, document);
    if (name === "des.schema.yaml") assertDesPackShape(relative, document);
  }
}

function loadPack(
  repoRoot: string,
  fluxPath: string,
  flux: FluxFile,
  pack: FluxPack,
  coreSchema: AnySchemaObject,
): LoadedExtension {
  const match = PACK_ID.exec(pack.pack);
  if (!match) {
    throw new SchemaLoadError(fluxPath, `Unknown extension pack ${pack.pack}. Validation halted.`);
  }
  const absolute = path.resolve(repoRoot, pack.schema);
  const relative = path.relative(repoRoot, absolute).split(path.sep).join("/");
  if (!fs.existsSync(absolute) || !relative || relative.startsWith("..")) {
    throw new SchemaLoadError(
      pack.schema,
      `Unknown extension pack ${pack.pack}. Schema file ${pack.schema} was not found. Validation halted.`,
    );
  }
  const document = readYamlFile(relative, absolute);
  assertExtensionDoesNotOverrideCore(relative, coreSchema, document);
  const version = typeof document.schema_version === "string" ? document.schema_version : "";
  if (version !== match[2]) {
    throw new SchemaLoadError(
      relative,
      `Unknown extension pack ${pack.pack}. schema_version is ${version || "(missing)"}. Validation halted.`,
    );
  }
  const typeCode = typeof document.type_code === "string" ? document.type_code : "";
  if (!/^[A-Z]{2,3}$/.test(typeCode) || (CORE_TYPES as readonly string[]).includes(typeCode)) {
    throw new SchemaLoadError(relative, `Extension type ${typeCode || "(missing)"} cannot replace a core type. Validation halted.`);
  }
  const subTypes = readSubTypes(relative, document);
  const routing = readRouting(fluxPath, flux, match[1], subTypes);
  if (match[1] === "des-pack") assertDesPackShape(relative, document);
  const merged = extendCoreSchema(coreSchema, document, typeCode, subTypes);
  assertMergedKeepsCore(relative, coreSchema, merged);
  return { pack: pack.pack, file: relative, typeCode, subTypes, routing, validate: compileSchema(merged) };
}

function assertDesPackShape(file: string, document: Record<string, unknown>): void {
  const subTypes = readSubTypes(file, document);
  if (!sameStrings(subTypes, [...DES_SUB_TYPES])) {
    throw new SchemaLoadError(file, `des-pack sub_types must be ${DES_SUB_TYPES.join(", ")}. Validation halted.`);
  }
  if (document.type_code !== "DES") {
    throw new SchemaLoadError(file, "des-pack type_code must be DES. Validation halted.");
  }
}

function readSubTypes(file: string, document: Record<string, unknown>): string[] {
  const required = document.required_extension_fields;
  if (!isRecord(required) || !isRecord(required.sub_type)) {
    throw new SchemaLoadError(file, "Extension is missing required sub_type. Validation halted.");
  }
  const values = required.sub_type.values;
  if (!Array.isArray(values) || values.some((item) => typeof item !== "string" || !item)) {
    throw new SchemaLoadError(file, "Extension sub_type values must be a list of strings. Validation halted.");
  }
  return values as string[];
}

function readRouting(fluxPath: string, flux: FluxFile, packName: string, subTypes: string[]): Record<string, string[]> {
  const raw = flux.validation_rules?.des_domain_routing;
  if (packName !== "des-pack") {
    if (!isRecord(raw)) return Object.fromEntries(subTypes.map((subType) => [subType, []]));
    return normalizeRouting(fluxPath, raw, subTypes);
  }
  if (!isRecord(raw)) {
    throw new SchemaLoadError(fluxPath, "des-pack requires des_domain_routing. Validation halted.");
  }
  const routing = normalizeRouting(fluxPath, raw, [...DES_SUB_TYPES]);
  for (const subType of DES_SUB_TYPES) {
    if (!sameStrings(routing[subType] ?? [], [...DES_DOMAIN_ROUTING[subType]])) {
      throw new SchemaLoadError(
        fluxPath,
        `des_domain_routing for ${subType} must be ${DES_DOMAIN_ROUTING[subType].join(", ")}. Validation halted.`,
      );
    }
  }
  return routing;
}

function normalizeRouting(file: string, raw: Record<string, unknown>, subTypes: string[]): Record<string, string[]> {
  const routing: Record<string, string[]> = {};
  for (const [subType, domains] of Object.entries(raw)) {
    if (!subTypes.includes(subType)) {
      throw new SchemaLoadError(file, `Unknown sub_type ${subType} in des_domain_routing. Validation halted.`);
    }
    if (!Array.isArray(domains) || domains.some((domain) => typeof domain !== "string")) {
      throw new SchemaLoadError(file, `des_domain_routing for ${subType} must be a list of domains. Validation halted.`);
    }
    routing[subType] = domains as string[];
  }
  for (const subType of subTypes) {
    if (!routing[subType]) {
      throw new SchemaLoadError(file, `des_domain_routing is missing sub_type ${subType}. Validation halted.`);
    }
  }
  return routing;
}

function assertValidationRules(file: string, flux: FluxFile): void {
  const rules = flux.validation_rules;
  if (!rules || rules.allow_extension_override_core !== false) {
    throw new SchemaLoadError(
      file,
      "allow_extension_override_core must be false. Extensions may add types and fields, never loosen the core. Validation halted.",
    );
  }
  if (rules.enforce_sequence_contiguity === false) {
    throw new SchemaLoadError(file, "enforce_sequence_contiguity cannot be turned off. Validation halted.");
  }
  if (rules.require_entity_resolution === false) {
    throw new SchemaLoadError(file, "require_entity_resolution cannot be turned off. Validation halted.");
  }
}

function assertExtensionDoesNotOverrideCore(file: string, coreSchema: AnySchemaObject, document: Record<string, unknown>): void {
  const extendsPath = document.extends;
  if (typeof extendsPath !== "string" || !CORE_EXTENDS.has(extendsPath)) {
    throw new SchemaLoadError(file, "Extension must extend the core schema. Validation halted.");
  }
  if ("status_values" in document || "statuses" in document) {
    throw new SchemaLoadError(
      file,
      "Extension cannot change core status values. allow_extension_override_core is false. Validation halted.",
    );
  }
  if (
    "drop_required" in document ||
    "removed_required" in document ||
    "omit_required" in document ||
    "optional_core_fields" in document ||
    "core_overrides" in document
  ) {
    throw new SchemaLoadError(
      file,
      "Extension cannot drop a core field or bypass the core schema. allow_extension_override_core is false. Validation halted.",
    );
  }
  const coreRequired = requiredFields(coreSchema);
  for (const bucket of [document.optional_extension_fields, document.optional_core_fields, document.properties]) {
    if (!isRecord(bucket)) continue;
    for (const [field, spec] of Object.entries(bucket)) {
      if (!coreRequired.includes(field) && field !== "source_id" && field !== "status") continue;
      const loosens = field === "source_id" || field === "status" || specRequiredFalse(spec) || coreRequired.includes(field);
      if (!loosens) continue;
      if (field === "source_id") {
        throw new SchemaLoadError(
          file,
          "Extension cannot make core field source_id optional. allow_extension_override_core is false. Validation halted.",
        );
      }
      if (field === "status" || statusValuesDiffer(spec, coreSchema)) {
        throw new SchemaLoadError(
          file,
          "Extension cannot change core status values. allow_extension_override_core is false. Validation halted.",
        );
      }
      throw new SchemaLoadError(
        file,
        `Extension cannot drop core field ${field}. allow_extension_override_core is false. Validation halted.`,
      );
    }
  }
  if (Array.isArray(document.required)) {
    for (const field of coreRequired) {
      if (!document.required.includes(field)) {
        throw new SchemaLoadError(
          file,
          `Extension cannot drop core field ${String(field)}. allow_extension_override_core is false. Validation halted.`,
        );
      }
    }
  }
  if (Array.isArray(document.drop_required)) {
    throw new SchemaLoadError(file, "Extension cannot drop a core field. allow_extension_override_core is false. Validation halted.");
  }
}

function assertMergedKeepsCore(file: string, coreSchema: AnySchemaObject, merged: AnySchemaObject): void {
  for (const field of requiredFields(coreSchema)) {
    if (!requiredFields(merged).includes(field)) {
      const detail = field === "source_id" ? "make core field source_id optional" : `drop core field ${field}`;
      throw new SchemaLoadError(
        file,
        `Extension cannot ${detail}. allow_extension_override_core is false. Validation halted.`,
      );
    }
  }
  const coreStatus = statusEnum(coreSchema);
  const mergedStatus = statusEnum(merged);
  if (!sameStrings(coreStatus, mergedStatus)) {
    throw new SchemaLoadError(
      file,
      "Extension cannot change core status values. allow_extension_override_core is false. Validation halted.",
    );
  }
}

function extendCoreSchema(
  coreSchema: AnySchemaObject,
  document: Record<string, unknown>,
  typeCode: string,
  subTypes: string[],
): AnySchemaObject {
  const schema = structuredClone(coreSchema) as AnySchemaObject;
  const properties = schema.properties;
  if (!isRecord(properties)) return schema;
  if (isRecord(properties.type) && Array.isArray(properties.type.enum) && !properties.type.enum.includes(typeCode)) {
    properties.type.enum = [...properties.type.enum, typeCode];
  }
  widenPattern(properties.id, typeCode);
  widenSupersedes(properties.supersedes, typeCode);
  properties.sub_type = { type: "string", enum: [...subTypes] };
  const required = Array.isArray(schema.required) ? [...schema.required] : [];
  if (!required.includes("sub_type")) required.push("sub_type");
  schema.required = required;
  const optional = document.optional_extension_fields;
  if (isRecord(optional)) {
    for (const [field, spec] of Object.entries(optional)) {
      if (requiredFields(coreSchema).includes(field)) continue;
      properties[field] = fieldToJsonSchema(spec);
    }
  }
  return schema;
}

function fieldToJsonSchema(spec: unknown): Record<string, unknown> {
  if (!isRecord(spec)) return {};
  if (spec.type === "enum" && Array.isArray(spec.values)) return { type: "string", enum: spec.values };
  if (spec.type === "array[string]") return { type: "array", items: { type: "string", minLength: 1 } };
  if (spec.type === "boolean") return { type: "boolean" };
  if (spec.type === "number") return { type: "number" };
  if (spec.type === "string") return { type: "string" };
  if (spec.type === "object") {
    const properties: Record<string, unknown> = {};
    if (isRecord(spec.properties)) {
      for (const [key, value] of Object.entries(spec.properties)) {
        if (value === "boolean") properties[key] = { type: "boolean" };
        else if (value === "number") properties[key] = { type: "number" };
        else if (value === "string") properties[key] = { type: "string" };
        else properties[key] = fieldToJsonSchema(value);
      }
    }
    return { type: "object", additionalProperties: false, properties };
  }
  return {};
}

function widenPattern(property: unknown, typeCode: string): void {
  if (!isRecord(property) || typeof property.pattern !== "string") return;
  const types = CORE_TYPES.join("|");
  if (property.pattern.includes(`(${types})`)) {
    property.pattern = property.pattern.replace(`(${types})`, `(${types}|${typeCode})`);
  }
}

function widenSupersedes(property: unknown, typeCode: string): void {
  if (!isRecord(property) || !Array.isArray(property.anyOf)) return;
  for (const branch of property.anyOf) widenPattern(branch, typeCode);
}

function assertCoreContract(schema: AnySchemaObject): void {
  const file = CORE_SCHEMA_PATH;
  const required = requiredFields(schema);
  if (required.length !== CORE_REQUIRED_FIELDS.length || required.some((field, index) => field !== CORE_REQUIRED_FIELDS[index])) {
    throw new SchemaLoadError(
      file,
      `Core schema must require exactly ${CORE_REQUIRED_FIELDS.join(", ")} in that order. Validation halted.`,
    );
  }
  const properties = isRecord(schema.properties) ? schema.properties : {};
  for (const field of REMOVED_CORE_FIELDS) {
    if (field in properties) {
      throw new SchemaLoadError(file, `Core schema cannot include removed field ${field}. Validation halted.`);
    }
  }
  if (!sameStrings(typeEnum(schema), [...CORE_TYPES])) {
    throw new SchemaLoadError(file, "Core type codes must stay DEC, REQ, ARC, DS, BR, WF, and OQ. Validation halted.");
  }
  if (!sameStrings(statusEnum(schema), [...CORE_STATUSES])) {
    throw new SchemaLoadError(file, "Core status values must stay the locked five. Validation halted.");
  }
  if (!required.includes("source_id")) {
    throw new SchemaLoadError(file, "Core schema must require source_id. Validation halted.");
  }
  const sourceId = isRecord(properties.source_id) ? properties.source_id : {};
  if (typeof sourceId.pattern !== "string" || !sourceId.pattern.includes("{8}") || !sourceId.pattern.includes("{12}")) {
    throw new SchemaLoadError(file, "Core source_id must be an 8 or 12 character sha256 hex. Validation halted.");
  }
  if (!SOURCE_ID_PATTERN.test("8a2f5e9c") || !SOURCE_ID_PATTERN.test("8a2f5e9c8a2f")) {
    throw new SchemaLoadError(file, "Core source_id must be an 8 or 12 character sha256 hex. Validation halted.");
  }
  const description = typeof schema.description === "string" ? schema.description : "";
  if (!description.includes("DS is Data Source")) {
    throw new SchemaLoadError(file, "Core schema must keep DS as Data Source. Validation halted.");
  }
}

function readCoreSchema(repoRoot: string): AnySchemaObject {
  const absolute = path.join(repoRoot, CORE_SCHEMA_PATH);
  if (!fs.existsSync(absolute)) {
    throw new SchemaLoadError(CORE_SCHEMA_PATH, "Missing core schema. Validation halted.");
  }
  const parsed = JSON.parse(fs.readFileSync(absolute, "utf8")) as unknown;
  if (!isRecord(parsed)) throw new SchemaLoadError(CORE_SCHEMA_PATH, "Core schema must be an object. Validation halted.");
  return parsed;
}

function readFlux(fluxPath: string): FluxFile {
  const parsed = readYamlFile(fluxPath, fluxPath);
  return parsed as FluxFile;
}

function readPacks(fluxPath: string, flux: FluxFile): FluxPack[] {
  const extensions = flux.schema_layers?.extensions;
  if (!Array.isArray(extensions)) return [];
  return extensions.map((entry, index) => {
    if (!isRecord(entry) || typeof entry.pack !== "string" || typeof entry.schema !== "string") {
      throw new SchemaLoadError(fluxPath, `Extension entry ${index} needs pack and schema. Validation halted.`);
    }
    return { pack: entry.pack, schema: entry.schema };
  });
}

function resolveFluxPath(repoRoot: string, requested: string | null | undefined): string | null {
  if (requested) return requested;
  const rootFlux = path.join(repoRoot, "flux.yaml");
  return fs.existsSync(rootFlux) ? rootFlux : null;
}

function readYamlFile(label: string, absolute: string): Record<string, unknown> {
  try {
    const parsed = parse(fs.readFileSync(absolute, "utf8")) as unknown;
    if (!isRecord(parsed)) throw new SchemaLoadError(label, "Schema file must be a mapping. Validation halted.");
    return parsed;
  } catch (error) {
    if (error instanceof SchemaLoadError) throw error;
    throw new SchemaLoadError(label, error instanceof Error ? error.message : "Invalid YAML. Validation halted.");
  }
}

function compileSchema(schema: AnySchemaObject): ValidateFunction {
  return new Ajv({ allErrors: true, strict: false }).compile(structuredClone(schema));
}

function requiredFields(schema: AnySchemaObject): string[] {
  return Array.isArray(schema.required) ? schema.required.filter((item): item is string => typeof item === "string") : [];
}

function typeEnum(schema: AnySchemaObject): string[] {
  const properties = schema.properties;
  if (!isRecord(properties) || !isRecord(properties.type) || !Array.isArray(properties.type.enum)) return [];
  return properties.type.enum.filter((item): item is string => typeof item === "string");
}

function statusEnum(schema: AnySchemaObject): string[] {
  const properties = schema.properties;
  if (!isRecord(properties) || !isRecord(properties.status) || !Array.isArray(properties.status.enum)) return [];
  return properties.status.enum.filter((item): item is string => typeof item === "string");
}

function statusValuesDiffer(spec: unknown, coreSchema: AnySchemaObject): boolean {
  if (!isRecord(spec)) return false;
  const values = spec.values ?? spec.enum;
  if (!Array.isArray(values)) return false;
  return !sameStrings(
    values.filter((item): item is string => typeof item === "string"),
    statusEnum(coreSchema),
  );
}

function specRequiredFalse(spec: unknown): boolean {
  return isRecord(spec) && spec.required === false;
}

function formatAjv(error: ErrorObject): string {
  const where = error.instancePath || "/";
  return `${where} ${error.message ?? "is invalid"}`.trim();
}

function sameStrings(left: string[], right: string[]): boolean {
  if (left.length !== right.length) return false;
  const rightSet = new Set(right);
  return left.every((item) => rightSet.has(item));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
