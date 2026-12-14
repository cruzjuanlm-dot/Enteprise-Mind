import assert from "node:assert/strict";
import test from "node:test";
import {
  selectWaitingOnYou,
  selectWaitingOnYouCount,
  WAITING_ON_YOU_UNOWNED_FIXTURE,
  waitingOnYouTotal,
} from "../src/lib/v2/waiting-on-you";
import { modelMode } from "../src/lib/llm";
import {
  changeRequestLabel,
  displayMode,
  workspaceModeSubline,
} from "../src/lib/v2/workspace-mode";

test("changeRequestLabel switches copy by workspace mode", () => {
  assert.equal(changeRequestLabel("qwedia"), "Change request");
  assert.equal(changeRequestLabel("flux"), "Draft PR");
});

test("displayMode prefers cookie over FLUX_MODEL_MODE for labels only", () => {
  assert.equal(displayMode("flux", { FLUX_MODEL_MODE: "qwedia" } as unknown as NodeJS.ProcessEnv), "flux");
  assert.equal(displayMode(undefined, { FLUX_MODEL_MODE: "flux" } as unknown as NodeJS.ProcessEnv), "flux");
  assert.equal(displayMode(null, {} as unknown as NodeJS.ProcessEnv), "qwedia");
  assert.equal(workspaceModeSubline("qwedia"), "Qwedia · test mode");
  assert.equal(workspaceModeSubline("flux"), "Flux · BYO stack");
});

test("modelMode ignores workspace-mode cookie and stays env-driven", () => {
  const qwediaEnv = { FLUX_MODEL_MODE: "qwedia" } as unknown as NodeJS.ProcessEnv;
  const fluxEnv = { FLUX_MODEL_MODE: "flux" } as unknown as NodeJS.ProcessEnv;
  const emptyEnv = {} as unknown as NodeJS.ProcessEnv;

  assert.equal(modelMode(qwediaEnv), "qwedia");
  assert.equal(modelMode(fluxEnv), "flux");
  assert.equal(modelMode(emptyEnv), "qwedia");

  // Cookie only affects displayMode — ModelAdapter routing must not follow it.
  assert.equal(displayMode("flux", qwediaEnv), "flux");
  assert.equal(modelMode(qwediaEnv), "qwedia");
  assert.equal(displayMode("qwedia", fluxEnv), "qwedia");
  assert.equal(modelMode(fluxEnv), "flux");
});

test("waiting-on-you total is reviews + owner questions + unowned (not tasks)", () => {
  assert.equal(
    selectWaitingOnYouCount({ pendingReviews: 2, questionsToOwner: 1, unownedItems: 1 }),
    4,
  );
  assert.equal(waitingOnYouTotal({ pendingReviews: 0, questionsToOwner: 0, unownedItems: 0 }), 0);

  const live = selectWaitingOnYou();
  assert.equal(live.total, live.breakdown.pendingReviews + live.breakdown.questionsToOwner + live.breakdown.unownedItems);
  assert.equal(live.breakdown.unownedItems, WAITING_ON_YOU_UNOWNED_FIXTURE.length);
  assert.ok(live.items.every((item) => item.kind === "review" || item.kind === "question" || item.kind === "unowned"));
});
