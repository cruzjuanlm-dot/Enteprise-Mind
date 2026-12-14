import { modelMode, type ModelMode } from "@/lib/llm";

export type WorkspaceMode = ModelMode;

/** Re-export env-driven ModelAdapter mode — never reads the workspace cookie. */
export { modelMode };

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

/**
 * Display-only mode for shell labels and badges.
 * Cookie override falls back to env-driven modelMode(); never used for ModelAdapter routing.
 */
export function displayMode(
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
