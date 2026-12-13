import fs from "node:fs";
import path from "node:path";
import { commitKnowledgeFiles as commitFiles } from "../durable-catalog";
import { githubToken } from "../recall/config";
import type { KnowledgeCommit, RepoAdapter } from "./types";

const REPO_NAME = /^[\w.-]+\/[\w.-]+$/;

export function knowledgeRepo(env: NodeJS.ProcessEnv): string {
  const value = env.KNOWLEDGE_REPO?.trim() ?? "";
  return REPO_NAME.test(value) ? value : "";
}

export function createRepoAdapter(options: {
  env?: NodeJS.ProcessEnv;
  root: string;
  fetch?: typeof fetch;
}): RepoAdapter {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetch ?? fetch;
  return {
    commitKnowledgeFiles(input: KnowledgeCommit) {
      return commitFiles(input);
    },
    readText(relativePath: string) {
      const remote = knowledgeRepo(env);
      if (remote) {
        return readGitHubText({
          repository: remote,
          relativePath,
          token: githubToken(env),
          fetchImpl,
        });
      }
      return Promise.resolve(readLocalText(options.root, relativePath));
    },
  };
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
  token: string;
  fetchImpl: typeof fetch;
}): Promise<string> {
  const safe = safeRelative(input.relativePath);
  const encoded = safe.split("/").map((part) => encodeURIComponent(part)).join("/");
  const headers = new Headers({
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "enterprise-mind",
  });
  if (input.token) headers.set("Authorization", `Bearer ${input.token}`);
  const response = await input.fetchImpl(`https://api.github.com/repos/${input.repository}/contents/${encoded}`, {
    headers,
  });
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
