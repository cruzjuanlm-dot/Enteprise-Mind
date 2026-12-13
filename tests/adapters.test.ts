import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createAdapters } from "../src/lib/adapters/config";
import { createDatabaseAdapter } from "../src/lib/adapters/database";
import { createModelAdapter, stubModelAdapter } from "../src/lib/adapters/model";
import { createRepoAdapter } from "../src/lib/adapters/repo";

function env(values: Record<string, string | undefined> = {}): NodeJS.ProcessEnv {
  return { NODE_ENV: "test", ...values };
}

test("the model stays off and makes no request when LLM_ENABLED is unset", async () => {
  let calls = 0;
  const fetchImpl = (async () => {
    calls += 1;
    throw new Error("network");
  }) as typeof fetch;
  const adapter = createModelAdapter(
    env({
      EXTRACTION_MODEL_API_KEY: "sk-test",
      QWEDIA_MODEL_BASE_URL: "https://example.invalid/v1",
    }),
    fetchImpl,
  );
  assert.equal(adapter.llmEnabled, false);
  assert.equal(adapter.mode, "qwedia");
  const units = await adapter.extractUnits("Decision: Keep the curve id\nDetails: The curve id is the record.");
  assert.equal(units[0]?.unitType, "DEC");
  assert.equal(calls, 0);

  const flux = createModelAdapter(env({ FLUX_MODEL_MODE: "flux" }), fetchImpl);
  assert.equal(flux.mode, "flux");
  assert.equal(flux.llmEnabled, false);
  await flux.extractUnits("Decision: Keep the curve id\nDetails: The curve id is the record.");
  assert.equal(calls, 0);
});

test("an enabled model without a key or URL does not call the network", async () => {
  let calls = 0;
  const fetchImpl = (async () => {
    calls += 1;
    throw new Error("network");
  }) as typeof fetch;
  await assert.rejects(
    () => createModelAdapter(env({ LLM_ENABLED: "true", FLUX_MODEL_MODE: "qwedia" }), fetchImpl).extractUnits("Decision: Keep the curve"),
    /model_misconfigured/,
  );
  assert.equal(calls, 0);
});

test("tests use a stub model adapter", async () => {
  const stub = stubModelAdapter(async () => []);
  assert.equal(stub.mode, "qwedia");
  assert.equal(stub.llmEnabled, false);
  assert.deepEqual(await stub.extractUnits("Decision: unused"), []);
});

test("unit reads fall back to the working tree", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "flux-repo-"));
  fs.mkdirSync(path.join(dir, "projects/kilnwatch/units"), { recursive: true });
  fs.writeFileSync(path.join(dir, "projects/kilnwatch/units/note.md"), "local unit");
  const repo = createRepoAdapter({ env: env(), root: dir });
  assert.equal(await repo.readText("projects/kilnwatch/units/note.md"), "local unit");
  await assert.rejects(async () => repo.readText("../secret.md"), /escapes/);
});

test("unit reads use the GitHub API when KNOWLEDGE_REPO is set", async () => {
  const payload = Buffer.from("remote unit", "utf8").toString("base64");
  let url = "";
  const fetchImpl = (async (input: RequestInfo | URL) => {
    url = String(input);
    return new Response(JSON.stringify({ encoding: "base64", content: payload }), { status: 200 });
  }) as typeof fetch;
  const repo = createRepoAdapter({
    env: env({ KNOWLEDGE_REPO: "hearthline/kilnwatch-notes" }),
    root: os.tmpdir(),
    fetch: fetchImpl,
  });
  assert.equal(await repo.readText("projects/kilnwatch/units/note.md"), "remote unit");
  assert.match(url, /\/repos\/hearthline\/kilnwatch-notes\/contents\/projects\/kilnwatch\/units\/note.md$/);
});

test("one config module wires the three adapters", () => {
  const wired = createAdapters({ env: env({ ENTERPRISE_MIND_DATA_MODE: "memory" }), root: os.tmpdir() });
  assert.equal(wired.model.llmEnabled, false);
  assert.equal(wired.database.dataMode(), "memory");
  assert.equal(createDatabaseAdapter(env({ ENTERPRISE_MIND_DATA_MODE: "memory" })).dataMode(), "memory");
});
