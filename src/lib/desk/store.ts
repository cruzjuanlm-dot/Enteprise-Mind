import { prepareWriteRoot } from "../knowledge-checkout";
import { collectUnits } from "../unit-index";
import { loadSeedEntities } from "../ontology";
import { addCompilation, type CompileOutcome } from "./compile";
import { findPublishedUnit, publishApprovedDeskUnit, publishPromotedDeskUnit, type DeskPublishDeps } from "./publish";
import { advanceMeeting, approveProposal, promoteUnit, rejectProposal, reviseUnit, saveProposal, type ReviewFailure, type ReviewOutcome } from "./review";
import { emptyDesk, type DeskProposal, type DeskSnapshot, type DeskUnit, type ProposalPatch } from "./types";
import type { DurableResult } from "../durable-catalog";

const globalDesk = globalThis as typeof globalThis & {
  __enterpriseMindDesk?: DeskSnapshot;
};

export function deskSnapshot(): DeskSnapshot {
  globalDesk.__enterpriseMindDesk ??= emptyDesk();
  return globalDesk.__enterpriseMindDesk;
}

export function replaceDesk(next: DeskSnapshot): void {
  globalDesk.__enterpriseMindDesk = next;
}

export function resetDesk(): void {
  globalDesk.__enterpriseMindDesk = emptyDesk();
}

export function knownEntityIds(root = process.cwd()): Set<string> {
  return new Set(loadSeedEntities(root).map((entity) => entity.id));
}

export function gitUnitIds(root = process.cwd()): string[] {
  return collectUnits(root).map((unit) => unit.id);
}

export function compileTranscript(text: string, now = new Date().toISOString()): CompileOutcome {
  const outcome = addCompilation(deskSnapshot(), text, now);
  replaceDesk(outcome.state);
  return outcome;
}

export function saveDeskProposal(id: string, patch: ProposalPatch): ReviewOutcome<DeskProposal> {
  const outcome = saveProposal(deskSnapshot(), id, patch);
  if (outcome.ok) replaceDesk(outcome.state);
  return outcome;
}

export function rejectDeskProposal(id: string): ReviewOutcome<DeskProposal> {
  const outcome = rejectProposal(deskSnapshot(), id);
  if (outcome.ok) replaceDesk(outcome.state);
  return outcome;
}

export type DeskPersistFailure = ReviewFailure | "read_only" | "not_saved";

export type DeskPersistResult<T> =
  | { ok: true; state: DeskSnapshot; value: T; publish: DurableResult }
  | { ok: false; reason: DeskPersistFailure; state: DeskSnapshot };

export async function approveDeskProposal(
  id: string,
  patch: ProposalPatch,
  now = new Date().toISOString(),
  root = process.cwd(),
  deps: Partial<DeskPublishDeps> = {},
): Promise<DeskPersistResult<DeskUnit>> {
  const state = deskSnapshot();
  const publishDeps = resolveDeps(deps);
  const appRoot = root;
  const working = await prepareWriteRoot({ env: publishDeps.env, fetch: publishDeps.fetch, appRoot });
  const ids = [...gitUnitIds(working), ...state.units.map((unit) => unit.id)];
  const outcome = approveProposal(state, id, patch, ids, knownEntityIds(appRoot), now);
  if (!outcome.ok) return outcome;
  const found = findPublishedUnit(working, {
    projectId: outcome.value.projectId,
    sourceId: outcome.value.sourceId,
    type: outcome.value.type,
    title: outcome.value.title,
  });
  const drafted = found
    ? { ...outcome.value, id: found.id, path: found.path, version: found.version }
    : outcome.value;
  let published: Awaited<ReturnType<typeof publishApprovedDeskUnit>>;
  try {
    published = await publishApprovedDeskUnit({ root: working, appRoot, unit: drafted, deps: publishDeps });
  } catch (error) {
    logPublishFailure(error);
    return { ok: false, reason: "not_saved", state };
  }
  if (!published.saved) return { ok: false, reason: published.mode === "read_only" ? "read_only" : "not_saved", state };
  const units = outcome.state.units.filter((unit) => unit.id !== outcome.value.id && unit.id !== published.unit.id);
  units.push(published.unit);
  const next: DeskSnapshot = { ...outcome.state, units };
  replaceDesk(next);
  return { ok: true, state: next, value: published.unit, publish: published };
}

export function reviseDeskUnit(id: string, patch: ProposalPatch, now = new Date().toISOString()): ReviewOutcome<DeskUnit> {
  const outcome = reviseUnit(deskSnapshot(), id, patch, now);
  if (outcome.ok) replaceDesk(outcome.state);
  return outcome;
}

export async function promoteDeskUnit(
  id: string,
  domain: string,
  root = process.cwd(),
  deps: Partial<DeskPublishDeps> = {},
): Promise<DeskPersistResult<{ id: string; scope: "company"; domain: import("../frontmatter").UnitDomain }>> {
  const state = deskSnapshot();
  const publishDeps = resolveDeps(deps);
  const appRoot = root;
  const working = await prepareWriteRoot({ env: publishDeps.env, fetch: publishDeps.fetch, appRoot });
  const outcome = promoteUnit(state, id, new Set(gitUnitIds(working)), domain);
  if (!outcome.ok) return outcome;
  const session = outcome.state.units.find((unit) => unit.id === id) ?? null;
  let published: Awaited<ReturnType<typeof publishPromotedDeskUnit>>;
  try {
    published = await publishPromotedDeskUnit({
      root: working,
      appRoot,
      id,
      domain: outcome.value.domain,
      session,
      deps: publishDeps,
    });
  } catch (error) {
    logPublishFailure(error);
    return { ok: false, reason: "not_saved", state };
  }
  if (!published.saved) return { ok: false, reason: published.mode === "read_only" ? "read_only" : "not_saved", state };
  replaceDesk(outcome.state);
  return { ok: true, state: outcome.state, value: outcome.value, publish: published };
}

function resolveDeps(deps: Partial<DeskPublishDeps>): DeskPublishDeps {
  return {
    env: deps.env ?? process.env,
    fetch: deps.fetch ?? globalThis.fetch,
    writes: deps.writes,
  };
}

function logPublishFailure(error: unknown): void {
  const code = error instanceof Error && "code" in error && typeof error.code === "string" ? error.code : "error";
  console.error(JSON.stringify({ event: "desk_publish_failed", code }));
}

export function advanceDeskMeeting(): DeskSnapshot {
  const next = advanceMeeting(deskSnapshot());
  replaceDesk(next);
  return next;
}
