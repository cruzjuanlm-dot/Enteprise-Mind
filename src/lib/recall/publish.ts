import fs from "node:fs";
import path from "node:path";
import { createAdapters } from "../adapters/config";
import { prepareWriteRoot } from "../knowledge-checkout";
import {
  readStaged,
  renderKnowledgeUnit,
  stageLedger,
  stageSeedFragment,
  stageTriage,
  stageUnitIndex,
  stageUnitRef,
  type DurableMode,
} from "../durable-catalog";
import { nextUnitId, unitRelativePath, type TypeCode } from "../frontmatter";
import type { MeetingNote, UnresolvedClaim } from "./transcript";
import { roleIdForOwner } from "./transcript";

export type PublishedNote = {
  id: string;
  name: string;
  summary: string;
  ownerRoleId: string | null;
};

export type PublishResult = {
  mode: DurableMode;
  note: string;
  pullRequestUrl: string | null;
  conversationPath: string;
  decisionPath: string | null;
  conversationId: string;
  decisionUnitId: string | null;
  actions: PublishedNote[];
  decisions: PublishedNote[];
};

type CatalogEntity = {
  id: string;
  type: string;
  name: string;
  summary: string;
  project_id?: string;
  state?: string;
  owner_role_id?: string;
};

type ResolvedNote = PublishedNote & { created: boolean };

const OWNER = "person-role.catalog-editor";

export async function publishMeetingUnits(input: {
  root: string;
  env: NodeJS.ProcessEnv;
  fetch: typeof fetch;
  meetingTitle: string;
  meetingDate?: string | null;
  hash: string;
  segmentCount: number;
  projectId: string;
  actions: MeetingNote[];
  decisions: MeetingNote[];
  unresolved: UnresolvedClaim[];
}): Promise<PublishResult> {
  const appRoot = input.root;
  input = { ...input, root: await prepareWriteRoot({ env: input.env, fetch: input.fetch, appRoot }) };
  const files = new Map<string, string>();
  const suffix = input.hash.slice(0, 8);
  const actions = input.actions.map((note) => catalogNote(input.root, files, "action_item", note, input.projectId));
  const decisions = input.decisions.map((note) => catalogNote(input.root, files, "decision", note, input.projectId));
  for (const decision of decisions) {
    if (!decision.created) continue;
    addRelationship(input.root, files, {
      id: `rel.governs.${slugify(decision.name)}`,
      type: "governs",
      fromType: "decision",
      fromId: decision.id,
      toType: "project",
      toId: input.projectId,
    });
  }
  for (const action of actions) {
    if (!action.created) continue;
    if (action.ownerRoleId) {
      addRelationship(input.root, files, {
        id: `rel.assigns.${slugify(action.name)}`,
        type: "assigns",
        fromType: "action_item",
        fromId: action.id,
        toType: "person_role",
        toId: action.ownerRoleId,
      });
    }
    if (decisions[0]) {
      addRelationship(input.root, files, {
        id: `rel.follows.${slugify(action.name)}`,
        type: "follows",
        fromType: "action_item",
        fromId: action.id,
        toType: "decision",
        toId: decisions[0].id,
      });
    }
  }
  const sourceShort = suffix;
  const sourceId = suffix;
  const summaryType: TypeCode = input.unresolved.length > 0 ? "OQ" : "BR";
  const existingIds = listUnitIds(input.root, input.projectId);
  const conversationId = nextUnitId(existingIds, input.projectId, sourceShort, summaryType);
  existingIds.push(conversationId);
  const decisionUnits = decisions.map((note) => {
    const id = nextUnitId(existingIds, input.projectId, sourceShort, "DEC");
    existingIds.push(id);
    return { note, id, path: unitRelativePath(input.projectId, id) };
  });
  const decisionUnitId = decisionUnits[0]?.id ?? null;
  const conversationPath = unitRelativePath(input.projectId, conversationId);
  const decisionPath = decisionUnits[0]?.path ?? null;
  const conversationEntities = unique([
    input.projectId,
    ...decisions.map((note) => note.id),
    ...actions.map((note) => note.id),
    OWNER,
  ]);

  files.set(
    conversationPath,
    renderKnowledgeUnit({
      id: conversationId,
      title: input.meetingTitle,
      type: summaryType,
      scope: "project",
      projectId: input.projectId,
      sourceId,
      owner: OWNER,
      body: conversationBody(input.meetingTitle, actions, decisions, input.segmentCount),
      status: "Proposed",
      domain: "enable",
      meeting: input.meetingTitle,
      meetingDate: meetingDateFrom(input.meetingDate),
      systemsTouched: "unknown",
      acceptanceCriteria: "unknown",
    }),
  );
  for (const decision of decisionUnits) {
    files.set(
      decision.path,
      renderKnowledgeUnit({
        id: decision.id,
        title: decision.note.name,
        type: "DEC",
        scope: "project",
        projectId: input.projectId,
        sourceId,
        owner: OWNER,
        body: decisionBody([decision.note]),
        status: "Proposed",
        domain: "enable",
        meeting: input.meetingTitle,
        meetingDate: meetingDateFrom(input.meetingDate),
        systemsTouched: "unknown",
        acceptanceCriteria: "unknown",
      }),
    );
  }
  stageTriage(
    input.root,
    files,
    input.unresolved.map((claim) => ({
      projectId: input.projectId,
      sourceId,
      kind: claim.kind,
      title: claim.title,
    })),
  );
  stageLedger(input.root, files, sourceId, input.meetingTitle, new Date().toISOString().slice(0, 10));
  rememberUnits(input.root, files, [
    {
      id: conversationId,
      unitType: summaryType,
      projectId: input.projectId,
      sourceId,
      title: input.meetingTitle,
      unitPath: conversationPath,
      entityIds: conversationEntities,
    },
    ...decisionUnits.map((decision) => ({
      id: decision.id,
      unitType: "DEC" as const,
      projectId: input.projectId,
      sourceId,
      title: decision.note.name,
      unitPath: decision.path,
      entityIds: unique([input.projectId, decision.note.id, OWNER]),
    })),
  ]);
  stageUnitIndex(input.root, files);

  const committed = await createAdapters({ env: input.env, root: input.root, fetch: input.fetch }).repo.commitKnowledgeFiles({
    root: input.root,
    appRoot,
    env: input.env,
    fetch: input.fetch,
    files,
    localOnly: ["_control/ledgers/unit-index.json"],
    branch: `flux/meeting-${suffix}`,
    title: `Draft meeting notes: ${input.meetingTitle}`,
    body: "Rule-based meeting notes. The transcript text was discarded. This pull request stores the summary units only.",
  });
  return {
    mode: committed.mode,
    note: committed.note,
    pullRequestUrl: committed.pullRequestUrl,
    conversationPath,
    decisionPath,
    conversationId,
    decisionUnitId,
    actions,
    decisions,
  };
}

function catalogNote(
  root: string,
  files: Map<string, string>,
  type: "action_item" | "decision",
  note: MeetingNote,
  projectId: string,
): ResolvedNote {
  const entities = readEntities(root, files);
  const existing = entities.find(
    (entity) => entity.type === type && entity.name.toLowerCase() === note.title.toLowerCase(),
  );
  const ownerRoleId = roleIdForOwner(note.ownerName);
  if (existing) {
    return { id: existing.id, name: existing.name, summary: existing.summary, ownerRoleId, created: false };
  }
  const prefix = type === "action_item" ? "action-item" : "decision";
  const id = `${prefix}.${slugify(note.title)}`;
  const entity: CatalogEntity = {
    id,
    type,
    name: note.title,
    summary: note.title,
    project_id: projectId,
    state: type === "action_item" ? "open" : "proposed",
    ...(ownerRoleId ? { owner_role_id: ownerRoleId } : {}),
  };
  entities.push(entity);
  files.set("ontology/seed/entities.json", `${JSON.stringify(entities, null, 2)}\n`);
  stageSeedFragment(root, files, entityInsert(entity), `'${entity.id}'`);
  return { id, name: note.title, summary: note.title, ownerRoleId, created: true };
}

function addRelationship(
  root: string,
  files: Map<string, string>,
  relationship: { id: string; type: string; fromType: string; fromId: string; toType: string; toId: string },
): void {
  const relative = "ontology/seed/relationships.json";
  const relationships = JSON.parse(readStaged(root, files, relative)) as { id: string; type: string; from: string; to: string }[];
  if (!relationships.some((item) => item.id === relationship.id)) {
    relationships.push({
      id: relationship.id,
      type: relationship.type,
      from: relationship.fromId,
      to: relationship.toId,
    });
    files.set(relative, `${JSON.stringify(relationships, null, 2)}\n`);
  }
  stageSeedFragment(
    root,
    files,
    `insert into flux.entity_relationships (id, relationship_type, from_type, from_id, to_type, to_id) values (${sql(relationship.id)}, ${sql(relationship.type)}, ${sql(relationship.fromType)}, ${sql(relationship.fromId)}, ${sql(relationship.toType)}, ${sql(relationship.toId)}) on conflict (id) do nothing;`,
    `'${relationship.id}'`,
  );
}

function entityInsert(entity: CatalogEntity): string {
  if (entity.type === "action_item") {
    return `insert into flux.action_items (id, name, summary, project_id, owner_role_id, state) values (${sql(entity.id)}, ${sql(entity.name)}, ${sql(entity.summary)}, ${sql(entity.project_id ?? "")}, ${entity.owner_role_id ? sql(entity.owner_role_id) : "null"}, ${sql(entity.state ?? "open")}) on conflict (id) do nothing;`;
  }
  return `insert into flux.decisions (id, name, summary, project_id, state) values (${sql(entity.id)}, ${sql(entity.name)}, ${sql(entity.summary)}, ${sql(entity.project_id ?? "")}, ${sql(entity.state ?? "proposed")}) on conflict (id) do nothing;`;
}

function listUnitIds(root: string, projectId: string): string[] {
  const slug = projectId.startsWith("project.") ? projectId.slice("project.".length) : projectId;
  const directory = path.join(root, "projects", slug, "units");
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory)
    .filter((name) => name.endsWith(".md"))
    .map((name) => name.slice(0, -".md".length));
}

function rememberUnits(
  root: string,
  files: Map<string, string>,
  units: {
    id: string;
    unitType: TypeCode;
    projectId: string;
    sourceId: string;
    title: string;
    unitPath: string;
    entityIds: string[];
  }[],
): void {
  for (const unit of units) {
    stageUnitRef(root, files, {
      id: unit.id,
      unitType: unit.unitType,
      scope: "project",
      projectId: unit.projectId,
      sourceId: unit.sourceId,
      title: unit.title,
      version: 1,
      status: "Proposed",
      owner: OWNER,
      unitPath: unit.unitPath,
      entityIds: unit.entityIds,
    });
  }
}

function conversationBody(title: string, actions: PublishedNote[], decisions: PublishedNote[], segmentCount: number): string {
  return [
    "## Summary",
    "",
    `${title} produced ${decisions.length} ${decisions.length === 1 ? "decision" : "decisions"} and ${actions.length} ${actions.length === 1 ? "action item" : "action items"}. ${segmentCount} transcript segments were counted and then discarded.`,
    "",
    "## Links",
    "",
    ...decisions.map((note) => `- Decision: ${note.id}`),
    ...actions.map((note) => `- Action: ${note.id}`),
    "",
    "## What was not kept",
    "",
    "The spoken transcript is not in this file. The artifact row keeps a hash, the segment count, and speaker labels.",
  ].join("\n");
}

function decisionBody(decisions: PublishedNote[]): string {
  return [
    "## Decision",
    "",
    ...decisions.map((note) => note.name),
    "",
    "## Consequence",
    "",
    "This file is the governed summary. The transcript it was drawn from was discarded after extraction.",
  ].join("\n");
}

function readEntities(root: string, files: Map<string, string>): CatalogEntity[] {
  return JSON.parse(readStaged(root, files, "ontology/seed/entities.json")) as CatalogEntity[];
}

function meetingDateFrom(value: string | null | undefined): string {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  return "";
}

function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return slug || "item";
}

function sql(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}
