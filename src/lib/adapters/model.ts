import { extractUnits } from "../extract";
import { llmEnabled, modelMode } from "../llm";
import type { ModelAdapter } from "./types";

export function createModelAdapter(
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl: typeof fetch = fetch,
): ModelAdapter {
  return {
    mode: modelMode(env),
    llmEnabled: llmEnabled(env),
    extractUnits(text: string) {
      return extractUnits(text, env, fetchImpl);
    },
  };
}

export function stubModelAdapter(
  extract: ModelAdapter["extractUnits"],
): ModelAdapter {
  return {
    mode: "qwedia",
    llmEnabled: false,
    extractUnits: extract,
  };
}
