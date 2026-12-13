import fs from "node:fs";
import path from "node:path";
import { createAdapters } from "../adapters/config";
import {
  renderKnowledgeUnit,
  stageCompanyScope,
  stageLedger,
  stageUnitIndex,
  stageUnitRef,
  withCompanyScope,
  type DurableResult,
  type DurableWrites,
} from "../durable-catalog";
import { parseFrontmatter, parseUnitId, type TypeCode, type UnitDomain } from "../frontmatter";
import { UNIT_INDEX_LEDGER } from "../unit-index";
import type { DeskUnit } from "./types";

const LOCAL_ONLY = [UNIT_INDEX_LEDGER];
const LEDGER_NOTE = "Approved on the desk. The transcript was not stored.";

export type DeskPublishDeps = {
  env: NodeJS.ProcessEnv;
  fetch: typeof fetch;
  writes?: DurableWrites;
};

export function findPublishedUnit(
  root: string,
  match: { projectId: string; sourceId: string; type: TypeCode; title: string },
): { id: string; path: string; markdown: string; version: number } | null {
  const slug = match.projectId.startsWith("project.") ? match.projectId.slice("project.".length) : match.projectId;
  const directory = path.join(root, "projects", slug, "units");
  if (!fs.existsSync(directory)) return null;
  const title = match.title.trim();
  for (const name of fs.readdirSync(directory).sort()) {
    if (!name.endsWith(".md")) continue;
    const relative = `projects/${slug}/units/${name}`;
    const markdown = fs.readFileSync(path.join(root, relative), "utf8");
    let data: Record<string, unknown>;
    try {
      data = parseFrontmatter(markdown).data;
    } catch {
      continue;
    }
    if (data.source_id !== match.sourceId || data.type !== match.type || String(data.title).trim() !== title) continue;
    return { id: String(data.id), path: relative, markdown, version: Number(data.version) || 1 };
  }
  return null;
}

export function renderDeskUnit(unit: DeskUnit): string {
  return renderKnowledgeUnit({
    id: unit.id,
    title: unit.title,
    type: unit.type,
    scope: unit.scope,
    projectId: unit.projectId,
    sourceId: unit.sourceId,
    owner: unit.owner,
    body: unit.body,
    status: "Confirmed",
    domain: unit.domain,
    meeting: unit.meeting,
    meetingDate: unit.meetingDate,
    systemsTouched: unit.systemsTouched,
    acceptanceCriteria: unit.acceptanceCriteria ? [unit.acceptanceCriteria] : [],
    supersedes: unit.supersedes,
  });
}

export async function publishApprovedDeskUnit(input: {
  root: string;
  appRoot?: string;
  unit: DeskUnit;
  deps: DeskPublishDeps;
}): Promise<DurableResult & { unit: DeskUnit }> {
  const found = findPublishedUnit(input.root, {
    projectId: input.unit.projectId,
    sourceId: input.unit.sourceId,
    type: input.unit.type,
    title: input.unit.title,
  });
  let unit: DeskUnit = found
    ? { ...input.unit, id: found.id, path: found.path, version: found.version }
    : input.unit;
  if (found && found.markdown === renderDeskUnit(unit)) {
    return { ...alreadySaved("This source and unit are already saved."), unit };
  }
  if (found) unit = { ...unit, version: found.version + 1 };

  const markdown = renderDeskUnit(unit);
  const files = new Map<string, string>([[unit.path, markdown]]);
  const day = unit.createdAt.slice(0, 10);
  stageLedger(input.root, files, unit.sourceId, LEDGER_NOTE, day);
  stageUnitRef(input.root, files, seedFromUnit(unit));
  if (unit.scope === "company" && unit.domain) stageCompanyScope(input.root, files, unit.id, unit.domain);
  stageUnitIndex(input.root, files);
  const committed = await createAdapters({
    env: input.deps.env,
    root: input.root,
    fetch: input.deps.fetch,
  }).repo.commitKnowledgeFiles({
    root: input.root,
    appRoot: input.appRoot ?? input.root,
    env: input.deps.env,
    fetch: input.deps.fetch,
    writes: input.deps.writes,
    files,
    localOnly: LOCAL_ONLY,
    branch: `flux/desk-${unit.id}`,
    title: `Draft unit: ${unit.title}`,
    body: "Desk approval. The transcript was not stored. This pull request stores the unit only.",
    updateExisting: true,
  });
  return { ...committed, unit };
}

export async function publishPromotedDeskUnit(input: {
  root: string;
  appRoot?: string;
  id: string;
  domain: UnitDomain;
  session: DeskUnit | null;
  deps: DeskPublishDeps;
}): Promise<DurableResult & { path: string }> {
  const parsed = parseUnitId(input.id);
  const relative = input.session?.path ?? (parsed ? `projects/${parsed.projectSlug}/units/${input.id}.md` : "");
  if (!relative) {
    return {
      mode: "working_tree",
      saved: false,
      pullRequestUrl: null,
      note: `Unit ${input.id} is not a catalog id, so the promotion was not saved.`,
      path: "",
    };
  }
  const absolute = path.join(input.root, relative);
  const onDisk = fs.existsSync(absolute) ? fs.readFileSync(absolute, "utf8") : null;
  let markdown: string;
  if (onDisk) {
    markdown = withCompanyScope(onDisk, input.domain);
  } else if (input.session) {
    markdown = renderDeskUnit({ ...input.session, scope: "company", domain: input.domain });
  } else {
    return {
      mode: "working_tree",
      saved: false,
      pullRequestUrl: null,
      note: `Unit ${input.id} is not in the catalog, so the promotion was not saved.`,
      path: relative,
    };
  }
  if (onDisk && markdown === onDisk) {
    return { ...alreadySaved("This unit is already company scope."), path: relative };
  }

  const data = parseFrontmatter(markdown).data;
  const sourceId = String(data.source_id);
  const files = new Map<string, string>([[relative, markdown]]);
  const day = (input.session?.createdAt ?? new Date().toISOString()).slice(0, 10);
  stageLedger(input.root, files, sourceId, LEDGER_NOTE, day);
  if (input.session) {
    stageUnitRef(input.root, files, seedFromUnit({ ...input.session, scope: "company", domain: input.domain, path: relative }));
  }
  stageCompanyScope(input.root, files, input.id, input.domain);
  stageUnitIndex(input.root, files);
  const committed = await createAdapters({
    env: input.deps.env,
    root: input.root,
    fetch: input.deps.fetch,
  }).repo.commitKnowledgeFiles({
    root: input.root,
    appRoot: input.appRoot ?? input.root,
    env: input.deps.env,
    fetch: input.deps.fetch,
    writes: input.deps.writes,
    files,
    localOnly: LOCAL_ONLY,
    branch: `flux/desk-${input.id}`,
    title: `Company scope: ${String(data.title)}`,
    body: "Company scope stays in the project file. The transcript was not stored.",
    updateExisting: true,
  });
  return { ...committed, path: relative };
}

function seedFromUnit(unit: DeskUnit) {
  return {
    id: unit.id,
    unitType: unit.type,
    scope: unit.scope,
    projectId: unit.projectId,
    sourceId: unit.sourceId,
    title: unit.title,
    version: unit.version,
    status: unit.status,
    owner: unit.owner,
    unitPath: unit.path,
    entityIds: unit.entities,
    domain: unit.scope === "company" ? unit.domain : null,
    acceptanceCriteria: unit.type === "REQ" ? unit.acceptanceCriteria : null,
  };
}

function alreadySaved(note: string): DurableResult {
  return { mode: "working_tree", saved: true, pullRequestUrl: null, note };
}
