import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { githubToken } from "./recall/config";
import {
  assertKnowledgeRepoConfigured,
  githubHeaders,
  isKnowledgePath,
  knowledgeRef,
  knowledgeRepo,
} from "./knowledge-repo";

const READ_CACHE_MS = 30_000;

const readCache = new Map<string, { root: string; at: number }>();

type TreeItem = { path?: string; type?: string; sha?: string };

export function clearKnowledgeReadCache(): void {
  readCache.clear();
}

export async function readWorkingTree(options: {
  env: NodeJS.ProcessEnv;
  fetch: typeof fetch;
  localRoot: string;
}): Promise<string> {
  assertKnowledgeRepoConfigured(options.env);
  const remote = knowledgeRepo(options.env);
  if (!remote) return options.localRoot;
  const ref = knowledgeRef(options.env);
  const key = `${remote}@${ref || "default"}`;
  const cached = readCache.get(key);
  if (options.env.NODE_ENV !== "test" && cached && Date.now() - cached.at < READ_CACHE_MS) {
    return cached.root;
  }
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), "flux-knowledge-read-"));
  await materializeKnowledge({
    repository: remote,
    ref,
    dest,
    token: githubToken(options.env),
    fetch: options.fetch,
  });
  if (options.env.NODE_ENV !== "test") readCache.set(key, { root: dest, at: Date.now() });
  return dest;
}

// Writes read the default branch. KNOWLEDGE_REF pins page reads and is not the pull request base.
export async function prepareWriteRoot(options: {
  env: NodeJS.ProcessEnv;
  fetch: typeof fetch;
  appRoot: string;
}): Promise<string> {
  assertKnowledgeRepoConfigured(options.env);
  const remote = knowledgeRepo(options.env);
  if (!remote) return options.appRoot;
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), "flux-knowledge-write-"));
  await materializeKnowledge({
    repository: remote,
    ref: "",
    dest,
    token: githubToken(options.env),
    fetch: options.fetch,
  });
  for (const name of ["ontology", "supabase"]) {
    const source = path.join(options.appRoot, name);
    if (!fs.existsSync(source)) continue;
    fs.cpSync(source, path.join(dest, name), { recursive: true });
  }
  return dest;
}

export async function materializeKnowledge(input: {
  repository: string;
  ref: string;
  dest: string;
  token: string;
  fetch: typeof fetch;
}): Promise<void> {
  const ref = input.ref || (await defaultBranch(input));
  const treeUrl = `https://api.github.com/repos/${input.repository}/git/trees/${encodeURIComponent(ref)}?recursive=1`;
  const tree = await githubJson(input.fetch, input.token, treeUrl);
  const body = tree as { tree?: TreeItem[]; truncated?: boolean };
  if (body.truncated) {
    throw new Error(`Knowledge tree for ${input.repository} was truncated. Refusing a partial read.`);
  }
  const blobs = (body.tree ?? []).filter(
    (item): item is { path: string; type: string; sha: string } =>
      item.type === "blob" && typeof item.path === "string" && typeof item.sha === "string" && isKnowledgePath(item.path),
  );
  await mapPool(blobs, 6, async (item) => {
    const blobUrl = `https://api.github.com/repos/${input.repository}/git/blobs/${item.sha}`;
    const blob = (await githubJson(input.fetch, input.token, blobUrl)) as { content?: string; encoding?: string };
    if (blob.encoding !== "base64" || typeof blob.content !== "string") {
      throw new Error(`Knowledge file ${item.path} was not a file in ${input.repository}.`);
    }
    const text = Buffer.from(blob.content.replace(/\s/g, ""), "base64").toString("utf8");
    const absolute = safeJoin(input.dest, item.path);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, text);
  });
}

async function defaultBranch(input: { repository: string; token: string; fetch: typeof fetch }): Promise<string> {
  const body = (await githubJson(input.fetch, input.token, `https://api.github.com/repos/${input.repository}`)) as {
    default_branch?: string;
  };
  if (!body.default_branch) throw new Error(`Knowledge repository ${input.repository} did not name a default branch.`);
  return body.default_branch;
}

async function githubJson(fetchImpl: typeof fetch, token: string, url: string): Promise<unknown> {
  const response = await fetchImpl(url, { headers: githubHeaders(token) });
  if (!response.ok) {
    throw new Error(
      `Knowledge repository was not readable (${response.status}) at ${redactUrl(url)}. A private repository needs GITHUB_TOKEN or FLUX_GITHUB_TOKEN.`,
    );
  }
  return response.json();
}

function redactUrl(url: string): string {
  return url.replace(/\/\/[^/]*@/, "//");
}

function safeJoin(root: string, relativePath: string): string {
  const normalized = relativePath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized || normalized.split("/").some((part) => part === "" || part === "." || part === "..")) {
    throw new Error("Knowledge path escapes the repository.");
  }
  const base = path.resolve(root);
  const absolute = path.resolve(base, normalized);
  if (absolute !== base && !absolute.startsWith(`${base}${path.sep}`)) {
    throw new Error("Knowledge path escapes the repository.");
  }
  return absolute;
}

async function mapPool<T>(items: T[], limit: number, fn: (item: T) => Promise<void>): Promise<void> {
  if (items.length === 0) return;
  let index = 0;
  async function worker(): Promise<void> {
    while (index < items.length) {
      const current = items[index];
      index += 1;
      if (current !== undefined) await fn(current);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
}
