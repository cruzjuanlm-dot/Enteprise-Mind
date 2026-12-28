import { createGateway, generateText, Output } from "ai";
import { z } from "zod";
import type { DraftUnit, FieldPresence, UnitType } from "./domain";
import { UNIT_TYPES } from "./domain";
import { extractConversationalUnits } from "./extract-conversation";
import { renderKnowledgeUnit } from "./durable-catalog";
import type { UnitDomain } from "./frontmatter";
import { describeKnowledgeUnitInstructions } from "./knowledge/instructions";
import { llmEnabled, modelMode, qwediaCredential, qwediaModel } from "./llm";

const HEADER =
  /^(?:([^:\n]{1,80}):\s+)?(ui screen|ui component|product spec|brand asset|dashboard artifact|org design|screen specification|design specification|design decision|pending task|open question|business rule|data source|decision|task|action|requirement|architecture|rule|workflow|procedure|risk|question|term|glossary)\s*:\s*(.+)$/i;
const FIELD =
  /^(owner|dependencies|dependency|systems touched|systems|acceptance criteria|acceptance|due date|due|approval required|approval|details|body|context)\s*:\s*(.*)$/i;
const UNKNOWN = /^(unknown|unspecified|tbd|n\/a|not specified|not stated)$/i;
const NONE = /^(none|no|nothing|no dependencies|no systems|-)$/i;
const APPROVAL_YES = /^(required|yes|true)$/i;
const APPROVAL_NO = /^(not required|no|false|optional)$/i;

const MAX_UNITS = 50;

const EXTRACTION_JSON_CONTRACT =
  'When this runtime asks for structured drafts instead of files, return JSON {"units":[...]}. ' +
  "Each unit has unitType (DEC, REQ, ARC, BR, WF, DS, or OQ), title, body, sourceExcerpt, " +
  "and owner, dependencies, systems, acceptanceCriteria, dueDate, approvalRequired. " +
  'Each of those six fields is {"presence":"known","value":...} or {"presence":"unknown"}. ' +
  "A design specification uses unitType DES and status Proposed. Never mark an extracted DES unit Confirmed. " +
  "Never invent an owner, system, date, dependency, acceptance criterion, or approval. Missing means unknown. " +
  "dueDate value must be YYYY-MM-DD. approvalRequired value must be boolean. dependencies and systems values must be string arrays. " +
  "Do not include the raw transcript in the JSON.";

export function extractionModelSystemPrompt(env: NodeJS.ProcessEnv = process.env, session?: string | null): string {
  const policy = describeKnowledgeUnitInstructions(
    session === undefined ? { env } : { env, session },
  ).instructions;
  return `${policy}\n\n${EXTRACTION_JSON_CONTRACT}`;
}

type Block = {
  kind: string;
  title: string;
  fields: Record<string, string>;
  raw: string[];
};

export function extractDeterministic(text: string): DraftUnit[] {
  const { units: labeled, consumed } = extractLabeledBlocks(text);
  const conversational = extractConversationalUnits(text, consumed, labeled);
  const merged = [...labeled];
  for (const unit of conversational) {
    if (merged.length >= MAX_UNITS) break;
    merged.push(unit);
  }
  return merged;
}

function extractLabeledBlocks(text: string): { units: DraftUnit[]; consumed: Set<number> } {
  const blocks: Block[] = [];
  const consumed = new Set<number>();
  let current: Block | null = null;
  let currentLines: number[] = [];
  const flush = () => {
    if (current) {
      blocks.push(current);
      for (const index of currentLines) consumed.add(index);
    }
    current = null;
    currentLines = [];
  };

  const lines = text.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]?.trim() ?? "";
    const header = line.match(HEADER);
    if (header) {
      flush();
      current = { kind: header[2].toLowerCase(), title: header[3].trim(), fields: {}, raw: [line] };
      currentLines = [index];
      continue;
    }
    if (!current || !line) {
      if (!line) flush();
      continue;
    }
    current.raw.push(line);
    currentLines.push(index);
    const field = line.match(FIELD);
    if (!field) continue;
    current.fields[canonicalField(field[1])] = field[2].trim();
  }
  flush();

  return {
    units: blocks.slice(0, MAX_UNITS).map(toDraft).filter((unit) => unit.title.length > 0),
    consumed,
  };
}

/** Extraction never ratifies a unit. A DES unit stays Proposed even if a model asks for Confirmed. */
export function sealExtractedStatus(unitType: string, requested: unknown): "Proposed" {
  if (unitType === "DES" && requested === "Confirmed") return "Proposed";
  return "Proposed";
}

export function renderExtractedDesignUnit(input: {
  id: string;
  title: string;
  projectId: string;
  sourceId: string;
  owner: string;
  body: string;
  meeting: string;
  meetingDate: string;
  domain: UnitDomain;
  systemsTouched?: string[] | "unknown";
  acceptanceCriteria?: string[] | "unknown";
  subType?: string | null;
  requestedStatus?: unknown;
  scope?: "project" | "company";
  relatedDecisions?: string[];
  relatedWorkflows?: string[];
}): string {
  return renderKnowledgeUnit({
    id: input.id,
    title: input.title,
    type: "DES",
    scope: input.scope ?? "project",
    projectId: input.projectId,
    sourceId: input.sourceId,
    owner: input.owner,
    body: input.body,
    status: sealExtractedStatus("DES", input.requestedStatus),
    subType: input.subType ?? null,
    domain: input.domain,
    meeting: input.meeting,
    meetingDate: input.meetingDate,
    systemsTouched: input.systemsTouched ?? "unknown",
    acceptanceCriteria: input.acceptanceCriteria ?? "unknown",
    relatedDecisions: input.relatedDecisions,
    relatedWorkflows: input.relatedWorkflows,
  });
}

export function sanitizeDraft(
  input: (Partial<DraftUnit> & { requestedStatus?: unknown }) | null | undefined,
): DraftUnit | null {
  if (!input) return null;
  const unitType = asExtractedType(input.unitType);
  const title = cleanText(input.title, 200);
  if (!unitType || !title) return null;
  const body = cleanText(input.body, 4000) || title;
  const excerpt = cleanText(input.sourceExcerpt, 2000) || title;
  const owner = presenceText(input.ownerPresence, input.ownerName, 120);
  const dependencies = presenceList(input.dependenciesPresence, input.dependencies);
  const systems = presenceList(input.systemsPresence, input.systemsTouched);
  const acceptance = presenceText(input.acceptancePresence, input.acceptanceCriteria, 1000);
  const due = presenceDate(input.duePresence, input.dueDate);
  const approval = presenceBoolean(input.approvalPresence, input.approvalRequired);
  return {
    unitType,
    subType: typeof input.subType === "string" ? input.subType : null,
    knowledgeStatus: sealExtractedStatus(unitType, input.requestedStatus),
    title,
    body,
    sourceExcerpt: excerpt,
    ownerName: owner.presence === "known" ? owner.value : null,
    ownerPresence: owner.presence,
    dependencies: dependencies.presence === "known" ? dependencies.value : [],
    dependenciesPresence: dependencies.presence,
    systemsTouched: systems.presence === "known" ? systems.value : [],
    systemsPresence: systems.presence,
    acceptanceCriteria: acceptance.presence === "known" ? acceptance.value : null,
    acceptancePresence: acceptance.presence,
    dueDate: due.presence === "known" ? due.value : null,
    duePresence: due.presence,
    approvalRequired: approval.presence === "known" ? approval.value : null,
    approvalPresence: approval.presence,
  };
}

const presenceTextSchema = z.object({
  presence: z.enum(["known", "unknown"]),
  value: z.string().optional(),
});
const presenceListSchema = z.object({
  presence: z.enum(["known", "unknown"]),
  value: z.array(z.string()).optional(),
});
const presenceBooleanSchema = z.object({
  presence: z.enum(["known", "unknown"]),
  value: z.boolean().optional(),
});

const extractionOutput = z.object({
  units: z.array(
    z.object({
      unitType: z.enum(["DEC", "REQ", "ARC", "BR", "WF", "DS", "OQ"]),
      title: z.string(),
      body: z.string(),
      sourceExcerpt: z.string(),
      owner: presenceTextSchema,
      dependencies: presenceListSchema,
      systems: presenceListSchema,
      acceptanceCriteria: presenceTextSchema,
      dueDate: presenceTextSchema,
      approvalRequired: presenceBooleanSchema,
    }),
  ),
});

export async function extractUnits(
  text: string,
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<DraftUnit[]> {
  if (!llmEnabled(env)) return extractDeterministic(text);
  if (modelMode(env) === "qwedia") return extractWithGateway(text, env, fetchImpl);
  const key = env.EXTRACTION_MODEL_API_KEY?.trim() ?? "";
  const base = env.FLUX_MODEL_BASE_URL?.trim() ?? "";
  if (!key || !base) throw new Error("model_misconfigured");
  const model = env.EXTRACTION_MODEL?.trim() || "flux";
  return extractWithModel(text, { key, base, model, fetchImpl });
}

async function extractWithGateway(
  text: string,
  env: NodeJS.ProcessEnv,
  fetchImpl: typeof fetch,
): Promise<DraftUnit[]> {
  const credential = qwediaCredential(env);
  if (!credential) throw new Error("model_misconfigured");
  const apiKey = env.AI_GATEWAY_API_KEY?.trim() ?? "";
  const gateway = createGateway({
    // A non-empty API key is sent as the bearer. An empty string skips the
    // env key and lets the SDK use VERCEL_OIDC_TOKEN (or the request header on Vercel).
    apiKey: credential === "api-key" ? apiKey : "",
    fetch: fetchImpl,
  });
  try {
    const { output } = await generateText({
      model: gateway(qwediaModel(env)),
      temperature: 0,
      maxRetries: 0,
      output: Output.object({ schema: extractionOutput, name: "units" }),
      system: extractionModelSystemPrompt(env),
      prompt: text.slice(0, 100_000),
      abortSignal: AbortSignal.timeout(30_000),
    });
    if (!output) throw new Error("model_request_failed");
    return readModelUnits(output).slice(0, MAX_UNITS);
  } catch (error) {
    if (error instanceof Error && error.message === "model_request_failed") throw error;
    throw new Error("model_request_failed");
  }
}

async function extractWithModel(
  text: string,
  config: { key: string; base: string; model: string; fetchImpl: typeof fetch },
): Promise<DraftUnit[]> {
  const endpoint = `${config.base.replace(/\/$/, "")}/chat/completions`;
  let response: Response;
  try {
    response = await config.fetchImpl(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: extractionModelSystemPrompt() },
          { role: "user", content: text.slice(0, 100_000) },
        ],
      }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new Error("model_request_failed");
  }
  if (!response.ok) throw new Error("model_request_failed");

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("model_request_failed");
  }
  const content = readModelContent(payload);
  if (!content) throw new Error("model_request_failed");
  let parsed: unknown;
  try {
    parsed = JSON.parse(content) as unknown;
  } catch {
    throw new Error("model_request_failed");
  }
  const units = readModelUnits(parsed);
  return units.slice(0, MAX_UNITS);
}

function readModelContent(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const choices = (payload as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || !choices[0] || typeof choices[0] !== "object") return null;
  const message = (choices[0] as { message?: unknown }).message;
  if (!message || typeof message !== "object") return null;
  const content = (message as { content?: unknown }).content;
  return typeof content === "string" ? content : null;
}

function readModelUnits(parsed: unknown): DraftUnit[] {
  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === "object" && Array.isArray((parsed as { units?: unknown }).units)
      ? (parsed as { units: unknown[] }).units
      : [];
  const drafts: DraftUnit[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const draft = sanitizeDraft({
      unitType: asExtractedType(record.unitType) ?? undefined,
      subType: typeof record.subType === "string" ? record.subType : null,
      requestedStatus: record.status,
      title: typeof record.title === "string" ? record.title : undefined,
      body: typeof record.body === "string" ? record.body : undefined,
      sourceExcerpt: typeof record.sourceExcerpt === "string" ? record.sourceExcerpt : undefined,
      ...fieldFrom(record.owner, "text"),
      ...listFieldFrom(record.dependencies, "dependencies"),
      ...listFieldFrom(record.systems, "systems"),
      ...fieldFrom(record.acceptanceCriteria, "acceptance"),
      ...fieldFrom(record.dueDate, "date"),
      ...fieldFrom(record.approvalRequired, "boolean"),
    });
    if (draft) drafts.push(draft);
  }
  return drafts;
}

function fieldFrom(value: unknown, kind: "text" | "acceptance" | "date" | "boolean"): Partial<DraftUnit> {
  const present = unpack(value);
  if (kind === "boolean") {
    return {
      approvalPresence: present.presence,
      approvalRequired: typeof present.value === "boolean" ? present.value : null,
    };
  }
  if (kind === "date") {
    return {
      duePresence: present.presence,
      dueDate: typeof present.value === "string" ? present.value : null,
    };
  }
  if (kind === "acceptance") {
    return {
      acceptancePresence: present.presence,
      acceptanceCriteria: typeof present.value === "string" ? present.value : null,
    };
  }
  return {
    ownerPresence: present.presence,
    ownerName: typeof present.value === "string" ? present.value : null,
  };
}

function listFieldFrom(value: unknown, kind: "dependencies" | "systems"): Partial<DraftUnit> {
  const present = unpack(value);
  const list = Array.isArray(present.value) ? present.value.filter((item): item is string => typeof item === "string") : [];
  if (kind === "dependencies") {
    return { dependenciesPresence: present.presence, dependencies: list };
  }
  return { systemsPresence: present.presence, systemsTouched: list };
}

function unpack(value: unknown): { presence: FieldPresence; value: unknown } {
  if (!value || typeof value !== "object") return { presence: "unknown", value: null };
  const presence = (value as { presence?: unknown }).presence;
  if (presence !== "known") return { presence: "unknown", value: null };
  return { presence: "known", value: (value as { value?: unknown }).value ?? null };
}

function toDraft(block: Block): DraftUnit {
  const unitType = kindToType(block.kind);
  const owner = knownText(block.fields.owner, false);
  const dependencies = knownList(block.fields.dependencies);
  const systems = knownList(block.fields.systems);
  const acceptance = knownText(block.fields.acceptance, false);
  const due = knownDate(block.fields.due);
  const approval = knownApproval(block.fields.approval);
  const body = cleanText(block.fields.details, 4000) || block.title;
  return {
    unitType,
    subType: subTypeFor(block.kind),
    knowledgeStatus: sealExtractedStatus(unitType, undefined),
    title: block.title.slice(0, 200),
    body,
    sourceExcerpt: block.raw.join("\n").slice(0, 2000),
    ownerName: owner.presence === "known" ? owner.value : null,
    ownerPresence: owner.presence,
    dependencies: dependencies.presence === "known" ? dependencies.value : [],
    dependenciesPresence: dependencies.presence,
    systemsTouched: systems.presence === "known" ? systems.value : [],
    systemsPresence: systems.presence,
    acceptanceCriteria: acceptance.presence === "known" ? acceptance.value : null,
    acceptancePresence: acceptance.presence,
    dueDate: due.presence === "known" ? due.value : null,
    duePresence: due.presence,
    approvalRequired: approval.presence === "known" ? approval.value : null,
    approvalPresence: approval.presence,
  };
}

function kindToType(kind: string): UnitType | "DES" {
  if (isDesignKind(kind)) return "DES";
  if (kind === "decision" || kind === "design decision") return "DEC";
  if (kind === "task" || kind === "pending task" || kind === "action" || kind === "requirement") return "REQ";
  if (kind === "architecture") return "ARC";
  if (kind === "business rule" || kind === "rule" || kind === "term" || kind === "glossary") return "BR";
  if (kind === "workflow" || kind === "procedure") return "WF";
  if (kind === "data source") return "DS";
  return "OQ";
}

function canonicalField(label: string): string {
  const value = label.toLowerCase();
  if (value.startsWith("owner")) return "owner";
  if (value.startsWith("depend")) return "dependencies";
  if (value.startsWith("system")) return "systems";
  if (value.startsWith("accept")) return "acceptance";
  if (value.startsWith("due")) return "due";
  if (value.startsWith("approv")) return "approval";
  return "details";
}

function knownText(value: string | undefined, allowNone: boolean): { presence: FieldPresence; value: string } {
  if (value === undefined || value === "" || UNKNOWN.test(value)) return { presence: "unknown", value: "" };
  if (!allowNone && NONE.test(value)) return { presence: "unknown", value: "" };
  return { presence: "known", value: value.slice(0, 1000) };
}

function knownList(value: string | undefined): { presence: FieldPresence; value: string[] } {
  if (value === undefined || value === "" || UNKNOWN.test(value)) return { presence: "unknown", value: [] };
  if (NONE.test(value)) return { presence: "known", value: [] };
  const items = value
    .split(/[;,]/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && !UNKNOWN.test(item))
    .slice(0, 20);
  return { presence: "known", value: items };
}

function knownDate(value: string | undefined): { presence: FieldPresence; value: string } {
  if (value === undefined || value === "" || UNKNOWN.test(value) || NONE.test(value)) {
    return { presence: "unknown", value: "" };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return { presence: "unknown", value: "" };
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    return { presence: "unknown", value: "" };
  }
  return { presence: "known", value };
}

function knownApproval(value: string | undefined): { presence: FieldPresence; value: boolean } {
  if (value === undefined || value === "" || UNKNOWN.test(value)) return { presence: "unknown", value: false };
  if (APPROVAL_YES.test(value)) return { presence: "known", value: true };
  if (APPROVAL_NO.test(value)) return { presence: "known", value: false };
  return { presence: "unknown", value: false };
}

function presenceText(
  presence: FieldPresence | undefined,
  value: string | null | undefined,
  max: number,
): { presence: FieldPresence; value: string } {
  const cleaned = cleanText(value, max);
  if (presence !== "known" || !cleaned || UNKNOWN.test(cleaned)) return { presence: "unknown", value: "" };
  return { presence: "known", value: cleaned };
}

function presenceList(
  presence: FieldPresence | undefined,
  value: string[] | undefined,
): { presence: FieldPresence; value: string[] } {
  if (presence !== "known" || !Array.isArray(value)) return { presence: "unknown", value: [] };
  return {
    presence: "known",
    value: value.map((item) => item.trim()).filter(Boolean).slice(0, 20),
  };
}

function presenceDate(
  presence: FieldPresence | undefined,
  value: string | null | undefined,
): { presence: FieldPresence; value: string } {
  if (presence !== "known") return { presence: "unknown", value: "" };
  return knownDate(value ?? undefined);
}

function presenceBoolean(
  presence: FieldPresence | undefined,
  value: boolean | null | undefined,
): { presence: FieldPresence; value: boolean } {
  if (presence !== "known" || typeof value !== "boolean") return { presence: "unknown", value: false };
  return { presence: "known", value };
}

function isDesignKind(kind: string): boolean {
  return (
    kind === "design specification" ||
    kind === "ui screen" ||
    kind === "screen specification" ||
    kind === "ui component" ||
    kind === "product spec" ||
    kind === "brand asset" ||
    kind === "dashboard artifact" ||
    kind === "org design"
  );
}

function subTypeFor(kind: string): string | null {
  if (kind === "ui screen" || kind === "screen specification") return "ui-screen";
  if (kind === "ui component") return "ui-component";
  if (kind === "product spec") return "product-spec";
  if (kind === "brand asset") return "brand-asset";
  if (kind === "dashboard artifact") return "dashboard-artifact";
  if (kind === "org design") return "org-design";
  return null;
}

function asExtractedType(value: unknown): UnitType | "DES" | null {
  if (value === "DES") return "DES";
  return typeof value === "string" && (UNIT_TYPES as readonly string[]).includes(value) ? (value as UnitType) : null;
}

function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}
