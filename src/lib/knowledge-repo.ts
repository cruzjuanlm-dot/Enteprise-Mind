const REPO_NAME = /^[\w.-]+\/[\w.-]+$/;
const REF_NAME = /^[\w./-]{1,128}$/;
const KNOWLEDGE_PATH = /^(?:INDEX\.md|(?:projects|comps|core|_control)\/.+)$/;

export class KnowledgeRepoUnsetError extends Error {
  readonly code = "knowledge_repo_unset" as const;

  constructor() {
    super(
      "KNOWLEDGE_REPO is unset. Set it to owner/name, for example cruzjuanlm-dot/flux-knowledge-base, so production can read and write the knowledge repository.",
    );
    this.name = "KnowledgeRepoUnsetError";
  }
}

export function knowledgeRepo(env: NodeJS.ProcessEnv): string {
  const value = env.KNOWLEDGE_REPO?.trim() ?? "";
  return REPO_NAME.test(value) ? value : "";
}

export function knowledgeRef(env: NodeJS.ProcessEnv): string {
  const value = env.KNOWLEDGE_REF?.trim() ?? "";
  if (!value) return "";
  if (!REF_NAME.test(value) || value.split("/").some((part) => part === "" || part === "." || part === "..")) {
    throw new Error("KNOWLEDGE_REF must be a branch, tag, or commit SHA.");
  }
  return value;
}

export function assertKnowledgeRepoConfigured(env: NodeJS.ProcessEnv): void {
  if (env.VERCEL_ENV === "production" && !knowledgeRepo(env)) {
    throw new KnowledgeRepoUnsetError();
  }
}

export function isKnowledgePath(relativePath: string): boolean {
  return KNOWLEDGE_PATH.test(relativePath.replace(/\\/g, "/"));
}

export function githubHeaders(token: string): Headers {
  const headers = new Headers({
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "enterprise-mind",
  });
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return headers;
}
