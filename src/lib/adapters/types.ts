import type { DraftUnit } from "../domain";
import type { DataMode } from "../env";
import type { DurableResult } from "../durable-catalog";
import type { ModelMode } from "../llm";
import type { Repository } from "../repository";

export type { DurableResult };

export interface ModelAdapter {
  readonly mode: ModelMode;
  readonly llmEnabled: boolean;
  extractUnits(text: string): Promise<DraftUnit[]>;
}

export type KnowledgeCommit = {
  root: string;
  appRoot?: string;
  env: NodeJS.ProcessEnv;
  fetch: typeof fetch;
  files: Map<string, string>;
  localOnly?: readonly string[];
  branch: string;
  title: string;
  body: string;
  updateExisting?: boolean;
  writes?: {
    writeFileSync: (file: string, content: string) => void;
    mkdirSync: (dir: string, options: { recursive: true }) => void;
    unlinkSync: (file: string) => void;
  };
};

export interface RepoAdapter {
  commitKnowledgeFiles(input: KnowledgeCommit): Promise<DurableResult>;
  readText(relativePath: string): Promise<string>;
  workingTree(): Promise<string>;
  commitRunState(input: { expectedVersion: number; body: string }): Promise<DurableResult>;
}

export interface DatabaseAdapter {
  dataMode(): DataMode;
  repository(clients?: { service: unknown; user: unknown }): Repository;
}
