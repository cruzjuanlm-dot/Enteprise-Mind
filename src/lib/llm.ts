export type ModelMode = "qwedia" | "flux";

/**
 * Mid-tier default for Qwedia extraction through Vercel AI Gateway.
 * Live catalog tag set: fast, structured-output, tool-use.
 * Input $0.40 / output $1.60 per million tokens (checked 2026-12-13).
 * Not a lite model, and not a reasoning model, so labeled extraction stays cheap.
 */
export const DEFAULT_QWEDIA_MODEL = "openai/gpt-4.1-mini";

export function llmEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  const flag = env.LLM_ENABLED?.trim().toLowerCase() ?? "";
  return flag === "1" || flag === "true" || flag === "yes" || flag === "on";
}

export function modelMode(env: NodeJS.ProcessEnv = process.env): ModelMode {
  const mode = env.FLUX_MODEL_MODE?.trim().toLowerCase() ?? "";
  return mode === "flux" ? "flux" : "qwedia";
}

export function qwediaModel(env: NodeJS.ProcessEnv = process.env): string {
  const configured = env.QWEDIA_MODEL?.trim() ?? "";
  return configured || DEFAULT_QWEDIA_MODEL;
}

/** API key wins. Otherwise the runtime OIDC token. Neither means the model is not configured. */
export function qwediaCredential(env: NodeJS.ProcessEnv = process.env): "api-key" | "oidc" | null {
  if (env.AI_GATEWAY_API_KEY?.trim()) return "api-key";
  if (env.VERCEL_OIDC_TOKEN?.trim()) return "oidc";
  return null;
}
