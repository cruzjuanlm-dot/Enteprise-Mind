import { modelMode, type ModelMode } from "@/lib/llm";

export type WorkspaceMode = ModelMode;

export const WORKSPACE_MODE_COOKIE = "flux_workspace_mode";

/** Qwedia mode says "Change request"; Flux mode says "Draft PR". */
export function changeRequestLabel(mode: WorkspaceMode): "Change request" | "Draft PR" {
  return mode === "flux" ? "Draft PR" : "Change request";
}

export function workspaceModeLabel(mode: WorkspaceMode): string {
  return mode === "flux" ? "Flux" : "Qwedia";
}

export function workspaceModeSubline(mode: WorkspaceMode, testMode = true): string {
  if (mode === "flux") return testMode ? "Flux · BYO stack" : "Flux";
  return testMode ? "Qwedia · test mode" : "Qwedia";
}

/** Prefer a cookie override for the avatar toggle; fall back to FLUX_MODEL_MODE via modelMode(). */
export function resolveWorkspaceMode(
  cookieValue: string | undefined | null,
  env: NodeJS.ProcessEnv = process.env,
): WorkspaceMode {
  const fromCookie = cookieValue?.trim().toLowerCase();
  if (fromCookie === "flux" || fromCookie === "qwedia") return fromCookie;
  return modelMode(env);
}

export function oppositeWorkspaceMode(mode: WorkspaceMode): WorkspaceMode {
  return mode === "flux" ? "qwedia" : "flux";
}
