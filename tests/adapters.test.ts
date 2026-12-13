import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createAdapters } from "../src/lib/adapters/config";
import { createDatabaseAdapter } from "../src/lib/adapters/database";
import { createModelAdapter, stubModelAdapter } from "../src/lib/adapters/model";
import { createRepoAdapter } from "../src/lib/adapters/repo";
import { DEFAULT_QWEDIA_MODEL } from "../src/lib/llm";

function env(values: Record<string, string | undefined> = {}): NodeJS.ProcessEnv {
  return { NODE_ENV: "test", ...values };
}

function fakeOidcToken(): string {
  const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url");
  return `${header}.${payload}.sig`;
}

function restoreEnv(name: "VERCEL_OIDC_TOKEN" | "AI_GATEWAY_API_KEY", previous: string | undefined): void {
  if (previous === undefined) delete process.env[name];
  else process.env[name] = previous;
}

const GATEWAY_UNITS = {
  units: [{
    unitType: "DEC",
    title: "Keep the curve id",
    body: "The curve id is the record.",
    sourceExcerpt: "Decision: Keep the curve id",
    owner: { presence: "unknown" },
    dependencies: { presence: "unknown" },
    systems: { presence: "unknown" },
    acceptanceCriteria: { presence: "unknown" },
    dueDate: { presence: "unknown" },
    approvalRequired: { presence: "unknown" },
  }],
};

function gatewayFetch(onRequest: (headers: Headers, url: string) => void): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (!url.startsWith("https://ai-gateway.vercel.sh/")) {
      throw new Error(`unexpected host ${url}`);
    }
    onRequest(new Headers(init?.headers), url);
    return new Response(
      JSON.stringify({
        content: [{ type: "text", text: JSON.stringify(GATEWAY_UNITS) }],
        finishReason: { unified: "stop", raw: "stop" },
        usage: { inputTokens: { total: 1 }, outputTokens: { total: 1, text: 1 } },
        warnings: [],
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  }) as typeof fetch;
}

test("the model stays off and makes no request when LLM_ENABLED is unset", async () => {
  let calls = 0;
  const fetchImpl = (async () => {
    calls += 1;
    throw new Error("network");
  }) as typeof fetch;
  const adapter = createModelAdapter(
    env({
      AI_GATEWAY_API_KEY: "gw-test",
      VERCEL_OIDC_TOKEN: "oidc-test",
      EXTRACTION_MODEL_API_KEY: "sk-test",
      FLUX_MODEL_BASE_URL: "https://example.invalid/v1",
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

test("an enabled qwedia model without a gateway credential does not call the network", async () => {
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

test("flux mode still posts only to the customer endpoint", async () => {
  const urls: string[] = [];
  const fetchImpl = (async (input: RequestInfo | URL) => {
    urls.push(String(input));
    return new Response(
      JSON.stringify({ choices: [{ message: { content: JSON.stringify({ units: [] }) } }] }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  }) as typeof fetch;
  const units = await createModelAdapter(
    env({
      LLM_ENABLED: "true",
      FLUX_MODEL_MODE: "flux",
      FLUX_MODEL_BASE_URL: "https://customer.example/v1",
      EXTRACTION_MODEL_API_KEY: "sk-customer",
      AI_GATEWAY_API_KEY: "gw-should-not-be-used",
    }),
    fetchImpl,
  ).extractUnits("Decision: Keep the curve id");
  assert.deepEqual(urls, ["https://customer.example/v1/chat/completions"]);
  assert.equal(units.length, 0);
});

test("qwedia prefers the API key when both credentials are present", async () => {
  const seen: { authorization: string; authMethod: string; model: string }[] = [];
  const fetchImpl = gatewayFetch((headers) => {
    seen.push({
      authorization: headers.get("authorization") ?? "",
      authMethod: headers.get("ai-gateway-auth-method") ?? "",
      model: headers.get("ai-language-model-id") ?? "",
    });
  });
  await createModelAdapter(
    env({
      LLM_ENABLED: "true",
      AI_GATEWAY_API_KEY: "gw-test",
      VERCEL_OIDC_TOKEN: "not-used",
      QWEDIA_MODEL: "openai/gpt-4.1-mini",
    }),
    fetchImpl,
  ).extractUnits("Decision: Keep the curve id");
  assert.equal(seen.length, 1);
  assert.equal(seen[0]?.authorization, "Bearer gw-test");
  assert.equal(seen[0]?.authMethod, "api-key");
  assert.equal(seen[0]?.model, "openai/gpt-4.1-mini");
});

test("qwedia uses the runtime OIDC token when no API key is set", async () => {
  const token = fakeOidcToken();
  const previousOidc = process.env.VERCEL_OIDC_TOKEN;
  const previousKey = process.env.AI_GATEWAY_API_KEY;
  delete process.env.AI_GATEWAY_API_KEY;
  process.env.VERCEL_OIDC_TOKEN = token;
  const seen: { authorization: string; authMethod: string }[] = [];
  const fetchImpl = gatewayFetch((headers) => {
    seen.push({
      authorization: headers.get("authorization") ?? "",
      authMethod: headers.get("ai-gateway-auth-method") ?? "",
    });
  });
  try {
    await createModelAdapter(env({ LLM_ENABLED: "true", VERCEL_OIDC_TOKEN: token }), fetchImpl).extractUnits("Decision: Keep the curve id");
  } finally {
    restoreEnv("VERCEL_OIDC_TOKEN", previousOidc);
    restoreEnv("AI_GATEWAY_API_KEY", previousKey);
  }
  assert.equal(seen.length, 1);
  assert.equal(seen[0]?.authorization, `Bearer ${token}`);
  assert.equal(seen[0]?.authMethod, "oidc");
});

test("a gateway error stays on the stub and becomes model_request_failed", async () => {
  let calls = 0;
  const fetchImpl = (async (input: RequestInfo | URL) => {
    calls += 1;
    const url = String(input);
    if (!url.startsWith("https://ai-gateway.vercel.sh/")) throw new Error(`unexpected host ${url}`);
    return new Response("no", { status: 502 });
  }) as typeof fetch;
  await assert.rejects(
    () =>
      createModelAdapter(env({ LLM_ENABLED: "true", AI_GATEWAY_API_KEY: "gw-test" }), fetchImpl).extractUnits(
        "Decision: Keep the curve",
      ),
    /model_request_failed/,
  );
  assert.equal(calls, 1);
});

test("qwedia extraction stubs the AI Gateway and never leaves that host", async () => {
  const seen: { url: string; authorization: string; authMethod: string; model: string }[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    seen.push({
      url,
      authorization: headers.get("authorization") ?? "",
      authMethod: headers.get("ai-gateway-auth-method") ?? "",
      model: headers.get("ai-language-model-id") ?? "",
    });
    assert.equal(url.startsWith("https://ai-gateway.vercel.sh/"), true);
    return new Response(
      JSON.stringify({
        content: [{ type: "text", text: JSON.stringify({ units: [{
          unitType: "DEC",
          title: "Keep the curve id",
          body: "The curve id is the record.",
          sourceExcerpt: "Decision: Keep the curve id",
          owner: { presence: "unknown" },
          dependencies: { presence: "unknown" },
          systems: { presence: "unknown" },
          acceptanceCriteria: { presence: "unknown" },
          dueDate: { presence: "unknown" },
          approvalRequired: { presence: "unknown" },
        }] }) }],
        finishReason: { unified: "stop", raw: "stop" },
        usage: { inputTokens: { total: 1 }, outputTokens: { total: 1, text: 1 } },
        warnings: [],
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  }) as typeof fetch;

  const units = await createModelAdapter(
    env({ LLM_ENABLED: "true", AI_GATEWAY_API_KEY: "gw-test" }),
    fetchImpl,
  ).extractUnits("Decision: Keep the curve id");
  assert.equal(seen.length, 1);
  assert.equal(seen[0]?.url, "https://ai-gateway.vercel.sh/v4/ai/language-model");
  assert.equal(seen[0]?.authorization, "Bearer gw-test");
  assert.equal(seen[0]?.authMethod, "api-key");
  assert.equal(seen[0]?.model, DEFAULT_QWEDIA_MODEL);
  assert.equal(units[0]?.unitType, "DEC");
  assert.equal(units[0]?.title, "Keep the curve id");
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
