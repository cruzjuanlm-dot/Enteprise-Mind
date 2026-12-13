export type ModelMode = "qwedia" | "flux";

export function llmEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  const flag = env.LLM_ENABLED?.trim().toLowerCase() ?? "";
  return flag === "1" || flag === "true" || flag === "yes" || flag === "on";
}

export function modelMode(env: NodeJS.ProcessEnv = process.env): ModelMode {
  const mode = env.FLUX_MODEL_MODE?.trim().toLowerCase() ?? "";
  return mode === "flux" ? "flux" : "qwedia";
}
