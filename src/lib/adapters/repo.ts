import fs from "node:fs";
import path from "node:path";
import { commitKnowledgeFiles as commitFiles } from "../durable-catalog";
import { readWorkingTree } from "../knowledge-checkout";
import {
  assertKnowledgeRepoConfigured,
  githubHeaders,
  knowledgeRef,
  knowledgeRepo,
  KnowledgeRepoUnsetError,
} from "../knowledge-repo";
import { githubToken } from "../recall/config";
import { RUN_STATE_PATH, writeRunState } from "../run-state";
import type { KnowledgeCommit, RepoAdapter } from "./types";

export { knowledgeRepo, KnowledgeRepoUnsetError };

export function createRepoAdapter(options: {
  env?: NodeJS.ProcessEnv;
  root: string;
  fetch?: typeof fetch;
}): RepoAdapter {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetch ?? fetch;
  return {
    async commitKnowledgeFiles(input: KnowledgeCommit) {
      assertKnowledgeRepoConfigured(input.env);
      return commitFiles(input);
    },
    workingTree() {
      return readWorkingTree({ env, fetch: fetchImpl, localRoot: options.root });
    },
    async commitRunState(input: { expectedVersion: number; body: string }) {
      assertKnowledgeRepoConfigured(env);
      const current = await readText(env, options.root, fetchImpl, RUN_STATE_PATH);
      const next = writeRunState(current, input.expectedVersion, input.body);
      return commitFiles({
        root: options.root,
        env,
        fetch: fetchImpl,
        files: new Map([[RUN_STATE_PATH, next]]),
        branch: "flux/run-state",
        title: "Update run state",
        body: "Optimistic lock for _control/RUN_STATE.md. The transcript was not stored.",
        updateExisting: true,
      });
    },
    readText(relativePath: string) {
      return readText(env, options.root, fetchImpl, relativePath);
    },
  };
}

async function readText(
  env: NodeJS.ProcessEnv,
  root: string,
  fetchImpl: typeof fetch,
  relativePath: string,
): Promise<string> {
  assertKnowledgeRepoConfigured(env);
  const remote = knowledgeRepo(env);
  if (remote) {
    return readGitHubText({
      repository: remote,
      relativePath,
      ref: knowledgeRef(env),
      token: githubToken(env),
      fetchImpl,
    });
  }
  return readLocalText(root, relativePath);
}

export function readLocalText(root: string, relativePath: string): string {
  const safe = safeRelative(relativePath);
  const base = path.resolve(root);
  const absolute = path.resolve(base, safe);
  if (absolute !== base && !absolute.startsWith(`${base}${path.sep}`)) {
    throw new Error("Knowledge path escapes the working tree.");
  }
  return fs.readFileSync(absolute, "utf8");
}

async function readGitHubText(input: {
  repository: string;
  relativePath: string;
  ref: string;
  token: string;
  fetchImpl: typeof fetch;
}): Promise<string> {
  const safe = safeRelative(input.relativePath);
  const encoded = safe.split("/").map((part) => encodeURIComponent(part)).join("/");
  const query = input.ref ? `?ref=${encodeURIComponent(input.ref)}` : "";
  const response = await input.fetchImpl(
    `https://api.github.com/repos/${input.repository}/contents/${encoded}${query}`,
    { headers: githubHeaders(input.token) },
  );
  if (!response.ok) {
    throw new Error(`Knowledge file ${safe} was not readable from ${input.repository} (${response.status}).`);
  }
  const body = (await response.json()) as { content?: string; encoding?: string };
  if (body.encoding !== "base64" || typeof body.content !== "string") {
    throw new Error(`Knowledge file ${safe} was not a file in ${input.repository}.`);
  }
  return Buffer.from(body.content.replace(/\n/g, ""), "base64").toString("utf8");
}

function safeRelative(relativePath: string): string {
  const normalized = relativePath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized || normalized.split("/").some((part) => part === ".." || part === "")) {
    throw new Error("Knowledge path escapes the repository.");
  }
  return normalized;
}
