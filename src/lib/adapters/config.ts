import { createDatabaseAdapter } from "./database";
import { createModelAdapter } from "./model";
import { createRepoAdapter } from "./repo";
import type { DatabaseAdapter, ModelAdapter, RepoAdapter } from "./types";

export type AdapterSet = {
  model: ModelAdapter;
  repo: RepoAdapter;
  database: DatabaseAdapter;
};

// One place that chooses the model, the knowledge repo, and the database.
// KNOWLEDGE_REPO unset reads the local root. Production refuses that and requires owner/name.
export function createAdapters(options?: {
  env?: NodeJS.ProcessEnv;
  root?: string;
  fetch?: typeof fetch;
}): AdapterSet {
  const env = options?.env ?? process.env;
  const root = options?.root ?? process.cwd();
  const fetchImpl = options?.fetch ?? fetch;
  return {
    model: createModelAdapter(env, fetchImpl),
    repo: createRepoAdapter({ env, root, fetch: fetchImpl }),
    database: createDatabaseAdapter(env),
  };
}
