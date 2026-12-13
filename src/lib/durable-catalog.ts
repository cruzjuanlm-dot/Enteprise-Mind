import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { stringify } from "yaml";
import { CORE_REQUIRED_FIELDS, type TypeCode, type UnitDomain, type UnitScope, type UnitStatus } from "./frontmatter";
import { parseFrontmatter } from "./frontmatter";
import { currentLedgerName, ledgerTextWithSource } from "./knowledge-checks";
import { isKnowledgePath, knowledgeRepo, KnowledgeRepoUnsetError } from "./knowledge-repo";
import { githubToken } from "./recall/config";
import { RecallError } from "./recall/errors";
import { nextTriageText, TRIAGE_HEADER, type TriageClaim } from "./triage";
import { collectUnits, UNIT_INDEX_LEDGER, unitIndexDocuments } from "./unit-index";

export type DurableMode = "working_tree" | "pull_request" | "read_only";

export type DurableResult = {
  mode: DurableMode;
  saved: boolean;
  pullRequestUrl: string | null;
  note: string;
};

export type DurableWrites = {
  writeFileSync: (file: string, content: string) => void;
  mkdirSync: (dir: string, options: { recursive: true }) => void;
  unlinkSync: (file: string) => void;
};

export type SeedUnit = {
  id: string;
  unitType: string;
  scope: string;
  projectId: string;
  sourceId: string;
  title: string;
  version: number;
  status: string;
  owner: string;
  unitPath: string;
  entityIds: string[];
  domain?: string | null;
  acceptanceCriteria?: string | null;
};

const READ_ONLY_CODES = new Set(["EROFS", "EPERM", "EACCES", "ENOTSUP"]);

const NO_TOKEN_NOTE =
  "GITHUB_TOKEN and FLUX_GITHUB_TOKEN are unset, so the units were written to the working tree. Set one of them to open a draft pull request.";
const NO_REPOSITORY_NOTE =
  "A GitHub token is set, but GITHUB_REPOSITORY is unset and the origin remote is not a GitHub repository, so the units were written to the working tree and no pull request was opened.";
const READ_ONLY_NOTE =
  "The filesystem is read-only and GITHUB_TOKEN and FLUX_GITHUB_TOKEN are unset, so nothing was written. Set one of them to open a draft pull request.";
const READ_ONLY_REPOSITORY_NOTE =
  "The filesystem is read-only, and a GitHub token is set, but GITHUB_REPOSITORY is unset and the origin remote is not a GitHub repository, so nothing was written.";

const nodeWrites: DurableWrites = {
  writeFileSync: (file, content) => {
    fs.writeFileSync(file, content);
  },
  mkdirSync: (dir, options) => {
    fs.mkdirSync(dir, options);
  },
  unlinkSync: (file) => {
    fs.unlinkSync(file);
  },
};

export function isReadOnlyError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error && typeof error.code === "string" ? error.code : "";
  if (READ_ONLY_CODES.has(code)) return true;
  const message = error instanceof Error ? error.message : "";
  return /read-only file system/i.test(message);
}

export function repositorySlug(env: NodeJS.ProcessEnv, cwd: string): string {
  const explicit = env.GITHUB_REPOSITORY?.trim() ?? "";
  if (/^[\w.-]+\/[\w.-]+$/.test(explicit)) return explicit;
  try {
    const remote = execFileSync("git", ["remote", "get-url", "origin"], { cwd, encoding: "utf8" }).trim();
    const match = /github\.com[:/]([\w.-]+\/[\w.-]+?)(?:\.git)?$/.exec(remote);
    return match?.[1] ?? "";
  } catch {
    return "";
  }
}

export function renderKnowledgeUnit(input: {
  id: string;
  title: string;
  type: TypeCode | "DES";
  scope: UnitScope;
  projectId: string;
  sourceId: string;
  owner: string;
  body: string;
  status?: UnitStatus;
  domain: UnitDomain;
  meeting: string;
  meetingDate: string;
  acceptanceCriteria?: string[] | "unknown";
  supersedes?: string | null;
  systemsTouched?: string[] | "unknown";
  subType?: string | null;
  relatedDecisions?: string[];
  relatedWorkflows?: string[];
  designArtifacts?: string[];
  targetPersonas?: string[];
  uiConstraints?: Record<string, unknown>;
}): string {
  const frontmatter: Record<string, unknown> = {
    id: input.id,
    type: input.type,
    status: input.status ?? "Proposed",
    domain: input.domain,
    scope: input.scope,
    title: input.title,
    owner: input.owner,
    meeting: input.meeting,
    meeting_date: input.meetingDate,
    source_id: input.sourceId,
    systems_touched: input.systemsTouched ?? "unknown",
    acceptance_criteria: input.acceptanceCriteria ?? "unknown",
    supersedes: input.supersedes ?? null,
  };
  if (input.subType) frontmatter.sub_type = input.subType;
  if (input.designArtifacts) frontmatter.design_artifacts = input.designArtifacts;
  if (input.targetPersonas) frontmatter.target_personas = input.targetPersonas;
  if (input.uiConstraints) frontmatter.ui_constraints = input.uiConstraints;
  if (input.relatedDecisions) frontmatter.related_decisions = input.relatedDecisions;
  if (input.relatedWorkflows) frontmatter.related_workflows = input.relatedWorkflows;
  const front = stringify(frontmatter, { lineWidth: 0 }).trimEnd();
  return `---\n${front}\n---\n\n${input.body.trim()}\n`;
}

const FRONT_KEYS = [
  ...CORE_REQUIRED_FIELDS,
  "sub_type",
  "design_artifacts",
  "target_personas",
  "ui_constraints",
  "related_decisions",
  "related_workflows",
] as const;

export function withCompanyScope(markdown: string, domain: UnitDomain): string {
  const parsed = parseFrontmatter(markdown);
  if (parsed.data.scope === "company" && parsed.data.domain === domain) {
    return markdown.endsWith("\n") ? markdown : `${markdown}\n`;
  }
  const next: Record<string, unknown> = {};
  for (const key of FRONT_KEYS) {
    if (key === "scope") next.scope = "company";
    else if (key === "domain") next.domain = domain;
    else if (parsed.data[key] !== undefined) next[key] = parsed.data[key];
  }
  const front = stringify(next, { lineWidth: 0 }).trimEnd();
  const body = parsed.body.replace(/^\n/, "").trim();
  return `---\n${front}\n---\n\n${body}\n`;
}

export function readStaged(root: string, files: Map<string, string>, relative: string): string {
  const staged = files.get(relative);
  if (staged !== undefined) return staged;
  return fs.readFileSync(path.join(root, relative), "utf8");
}

export function hasStaged(root: string, files: Map<string, string>, relative: string): boolean {
  return files.has(relative) || fs.existsSync(path.join(root, relative));
}

export function stageLedger(root: string, files: Map<string, string>, sourceId: string, note: string, day: string): void {
  const relative = path.posix.join("_control/ledgers", currentLedgerName(root));
  const current = hasStaged(root, files, relative) ? readStaged(root, files, relative) : "";
  const next = ledgerTextWithSource(current, sourceId, note, day);
  if (next !== current) files.set(relative, next);
}

export function stageTriage(root: string, files: Map<string, string>, claims: TriageClaim[]): void {
  if (claims.length === 0) return;
  const relative = "_control/triage.md";
  const existing = hasStaged(root, files, relative) ? readStaged(root, files, relative) : TRIAGE_HEADER;
  const next = nextTriageText(existing, claims);
  if (next !== existing) files.set(relative, next);
}

export function stageUnitIndex(root: string, files: Map<string, string>): void {
  const documents = unitIndexDocuments(collectUnits(root, files));
  files.set("INDEX.md", documents.markdown);
  files.set(UNIT_INDEX_LEDGER, documents.ledger);
}

export function stageSeedFragment(root: string, files: Map<string, string>, fragment: string, key: string): void {
  const relative = "supabase/seed_entities.sql";
  if (!hasStaged(root, files, relative)) return;
  const sqlText = readStaged(root, files, relative);
  if (sqlText.includes(key)) return;
  const commitAt = sqlText.lastIndexOf("\ncommit;");
  const next = commitAt === -1 ? `${sqlText.trimEnd()}\n\n${fragment}\n` : `${sqlText.slice(0, commitAt)}\n${fragment}${sqlText.slice(commitAt)}`;
  files.set(relative, next.endsWith("\n") ? next : `${next}\n`);
}

export function stageUnitRef(root: string, files: Map<string, string>, unit: SeedUnit): void {
  const columns = [
    "id",
    "unit_type",
    "scope",
    "project_id",
    "source_id",
    "title",
    "version",
    "status",
    "owner",
    "unit_path",
    "commit_sha",
    "supersedes",
  ];
  const values = [
    sql(unit.id),
    sql(unit.unitType),
    sql(unit.scope),
    sql(unit.projectId),
    sql(unit.sourceId),
    sql(unit.title),
    String(unit.version),
    sql(unit.status),
    sql(unit.owner),
    sql(unit.unitPath),
    "null",
    "null",
  ];
  if (unit.domain) {
    columns.push("domain");
    values.push(sql(unit.domain));
  }
  if (unit.acceptanceCriteria) {
    columns.push("acceptance_criteria");
    values.push(sql(unit.acceptanceCriteria));
  }
  const ref = `insert into flux.unit_refs (${columns.join(", ")}) values (${values.join(", ")}) on conflict (id) do nothing;`;
  const links = unit.entityIds.map(
    (entityId) =>
      `insert into flux.unit_ref_entities (unit_id, entity_id) values (${sql(unit.id)}, ${sql(entityId)}) on conflict (unit_id, entity_id) do nothing;`,
  );
  stageSeedFragment(root, files, [ref, ...links].join("\n"), `'${unit.id}'`);
}

export function stageCompanyScope(root: string, files: Map<string, string>, id: string, domain: UnitDomain): void {
  const statement = `update flux.unit_refs set scope = 'company', domain = ${sql(domain)} where id = ${sql(id)};`;
  stageSeedFragment(root, files, statement, statement);
}

export async function commitKnowledgeFiles(input: {
  root: string;
  env: NodeJS.ProcessEnv;
  fetch: typeof fetch;
  files: Map<string, string>;
  localOnly?: readonly string[];
  branch: string;
  title: string;
  body: string;
  updateExisting?: boolean;
  writes?: DurableWrites;
  appRoot?: string;
}): Promise<DurableResult> {
  const named = knowledgeRepo(input.env);
  if (input.env.VERCEL_ENV === "production" && !named) throw new KnowledgeRepoUnsetError();
  const writes = input.writes ?? nodeWrites;
  const localOnly = new Set(input.localOnly ?? []);
  const diskFiles = named && isAppCheckout(input.root)
    ? new Map([...input.files].filter(([relative]) => !isKnowledgePath(relative)))
    : input.files;
  let writable = diskFiles.size > 0 && filesystemWritable(input.root, writes);
  if (writable) {
    try {
      writeAll(input.root, diskFiles, writes);
    } catch (error) {
      if (!isReadOnlyError(error)) throw error;
      writable = false;
    }
  }
  if (named && input.appRoot && path.resolve(input.appRoot) !== path.resolve(input.root)) {
    const extras = new Map([...input.files].filter(([relative]) => !isKnowledgePath(relative)));
    if (extras.size > 0 && filesystemWritable(input.appRoot, writes)) {
      try {
        writeAll(input.appRoot, extras, writes);
      } catch (error) {
        if (!isReadOnlyError(error)) throw error;
      }
    }
  }

  const token = githubToken(input.env);
  const repository = named || (token ? repositorySlug(input.env, input.root) : "");
  if (!writable && !token) {
    return { mode: "read_only", saved: false, pullRequestUrl: null, note: READ_ONLY_NOTE };
  }
  if (!writable && !repository) {
    return { mode: "read_only", saved: false, pullRequestUrl: null, note: READ_ONLY_REPOSITORY_NOTE };
  }
  if (!token) {
    return { mode: "working_tree", saved: true, pullRequestUrl: null, note: NO_TOKEN_NOTE };
  }
  if (!repository) {
    return { mode: "working_tree", saved: true, pullRequestUrl: null, note: NO_REPOSITORY_NOTE };
  }

  const pullFiles = new Map(
    [...input.files].filter(([relative]) => !localOnly.has(relative) && (!named || isKnowledgePath(relative))),
  );
  if (pullFiles.size === 0) {
    return {
      mode: writable ? "working_tree" : "read_only",
      saved: writable,
      pullRequestUrl: null,
      note: writable ? "No knowledge files were included in a pull request." : READ_ONLY_NOTE,
    };
  }
  const url = await openDraftPullRequest({
    fetch: input.fetch,
    token,
    repository,
    base: named ? "main" : input.env.GITHUB_BASE_REF?.trim() || "main",
    branch: input.branch,
    title: input.title,
    body: input.body,
    files: pullFiles,
    updateExisting: input.updateExisting === true,
  });
  return { mode: "pull_request", saved: true, pullRequestUrl: url, note: "Opened a draft pull request." };
}

function isAppCheckout(root: string): boolean {
  return fs.existsSync(path.join(root, "package.json")) && fs.existsSync(path.join(root, "src/app"));
}

function filesystemWritable(root: string, writes: DurableWrites): boolean {
  const probe = path.join(root, `.flux-write-probe-${process.pid}`);
  try {
    writes.writeFileSync(probe, "ok");
  } catch (error) {
    if (isReadOnlyError(error)) return false;
    throw error;
  }
  try {
    writes.unlinkSync(probe);
  } catch (error) {
    if (!isReadOnlyError(error)) throw error;
  }
  return true;
}

function writeAll(root: string, files: Map<string, string>, writes: DurableWrites): void {
  for (const [relative, content] of files) {
    const absolute = path.join(root, relative);
    writes.mkdirSync(path.dirname(absolute), { recursive: true });
    writes.writeFileSync(absolute, content);
  }
}

async function openDraftPullRequest(input: {
  fetch: typeof fetch;
  token: string;
  repository: string;
  base: string;
  branch: string;
  title: string;
  body: string;
  files: Map<string, string>;
  updateExisting: boolean;
}): Promise<string> {
  const baseRef = await github(input, `/repos/${input.repository}/git/ref/heads/${input.base}`);
  if (!baseRef.ok) throw new RecallError("github_request_failed", 502);
  const baseBody = (await baseRef.json()) as { object?: { sha?: string } };
  const baseSha = baseBody.object?.sha;
  if (!baseSha) throw new RecallError("github_request_failed", 502);

  const existing = await github(input, `/repos/${input.repository}/git/ref/heads/${input.branch}`);
  let parentSha = baseSha;
  let branchReady = false;
  if (existing.ok) {
    if (input.updateExisting) {
      const existingBody = (await existing.json()) as { object?: { sha?: string } };
      if (!existingBody.object?.sha) throw new RecallError("github_request_failed", 502);
      parentSha = existingBody.object.sha;
    } else {
      branchReady = true;
    }
  } else if (existing.status !== 404) {
    throw new RecallError("github_request_failed", 502);
  }

  if (!branchReady) {
    const treeEntries: { path: string; mode: "100644"; type: "blob"; sha: string }[] = [];
    for (const [filePath, content] of input.files) {
      const blob = await github(input, `/repos/${input.repository}/git/blobs`, {
        method: "POST",
        body: JSON.stringify({ content, encoding: "utf-8" }),
      });
      if (!blob.ok) throw new RecallError("github_request_failed", 502);
      const blobBody = (await blob.json()) as { sha?: string };
      if (!blobBody.sha) throw new RecallError("github_request_failed", 502);
      treeEntries.push({ path: filePath, mode: "100644", type: "blob", sha: blobBody.sha });
    }
    const tree = await github(input, `/repos/${input.repository}/git/trees`, {
      method: "POST",
      body: JSON.stringify({ base_tree: parentSha, tree: treeEntries }),
    });
    if (!tree.ok) throw new RecallError("github_request_failed", 502);
    const treeBody = (await tree.json()) as { sha?: string };
    if (!treeBody.sha) throw new RecallError("github_request_failed", 502);
    const commit = await github(input, `/repos/${input.repository}/git/commits`, {
      method: "POST",
      body: JSON.stringify({ message: input.title, tree: treeBody.sha, parents: [parentSha] }),
    });
    if (!commit.ok) throw new RecallError("github_request_failed", 502);
    const commitBody = (await commit.json()) as { sha?: string };
    if (!commitBody.sha) throw new RecallError("github_request_failed", 502);
    if (existing.ok) {
      const updated = await github(input, `/repos/${input.repository}/git/refs/heads/${input.branch}`, {
        method: "PATCH",
        body: JSON.stringify({ sha: commitBody.sha }),
      });
      if (!updated.ok) throw new RecallError("github_request_failed", 502);
    } else {
      const ref = await github(input, `/repos/${input.repository}/git/refs`, {
        method: "POST",
        body: JSON.stringify({ ref: `refs/heads/${input.branch}`, sha: commitBody.sha }),
      });
      if (!ref.ok) throw new RecallError("github_request_failed", 502);
    }
  }

  if (existing.ok) {
    const head = `${input.repository.split("/")[0]}:${input.branch}`;
    const pulls = await github(input, `/repos/${input.repository}/pulls?head=${encodeURIComponent(head)}&state=open`);
    if (!pulls.ok) throw new RecallError("github_request_failed", 502);
    const list = (await pulls.json()) as { html_url?: string }[];
    if (list[0]?.html_url) return list[0].html_url;
  }

  const created = await github(input, `/repos/${input.repository}/pulls`, {
    method: "POST",
    body: JSON.stringify({
      title: input.title,
      head: input.branch,
      base: input.base,
      draft: true,
      body: input.body,
    }),
  });
  if (!created.ok) throw new RecallError("github_request_failed", 502);
  const pull = (await created.json()) as { html_url?: string };
  if (!pull.html_url) throw new RecallError("github_request_failed", 502);
  return pull.html_url;
}

async function github(input: { fetch: typeof fetch; token: string }, apiPath: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${input.token}`);
  headers.set("Accept", "application/vnd.github+json");
  headers.set("X-GitHub-Api-Version", "2022-11-28");
  headers.set("User-Agent", "enterprise-mind");
  if (init?.body) headers.set("Content-Type", "application/json");
  return input.fetch(`https://api.github.com${apiPath}`, { ...init, headers });
}

function sql(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}
