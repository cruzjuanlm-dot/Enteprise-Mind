import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { handleAdminCreate, handleAdminRevoke } from "../src/lib/admin/http";
import { adminSessionValue } from "../src/lib/admin/gate";
import { buildAdminView } from "../src/lib/admin/view";
import { handleMcp, MCP_CLIENT_ACCEPT } from "../src/lib/mcp/handle";
import { MemoryRecallStore } from "../src/lib/recall/store";
import { verifyMcpBearer } from "../src/lib/tokens/authenticate";
import { hashToken, TokenAuthError } from "../src/lib/tokens/crypto";
import { MemoryTokenStore } from "../src/lib/tokens/memory-store";
import { HEARTHLINE_ADMIN_ID, HEARTHLINE_EDITOR_ID } from "../src/lib/tokens/seed-meta";
import { FIXTURE_PEPPER } from "./fixtures/hearthline-tokens";

const root = path.resolve(import.meta.dirname, "..");
const knowledge = path.join(root, "tests/fixtures/knowledge");
const NOW = Date.parse("2026-11-24T12:00:00.000Z");
const SECRET = "admin-test-secret";

test("admin issue fails closed without the secret or pepper and stores only a hash", async () => {
  const store = new MemoryTokenStore();
  const before = (await store.listAllMetadata()).length;

  const closed = await handleAdminCreate(json({ subscriberId: HEARTHLINE_EDITOR_ID, scopes: ["units:read"] }), {
    env: { NODE_ENV: "test" },
    store,
    now: () => NOW,
    authorizationHeader: `Bearer ${SECRET}`,
    adminCookie: null,
  });
  assert.equal(closed.status, 403);
  assert.equal(((await closed.json()) as { error: string }).error, "admin_unconfigured");
  assert.equal((await store.listAllMetadata()).length, before);

  const unsigned = await handleAdminCreate(json({ subscriberId: HEARTHLINE_EDITOR_ID, scopes: ["units:read"] }), {
    env: env(),
    store,
    now: () => NOW,
    authorizationHeader: null,
    adminCookie: null,
  });
  assert.equal(unsigned.status, 403);
  assert.equal(((await unsigned.json()) as { error: string }).error, "admin_forbidden");

  const missingPepper = await handleAdminCreate(json({ subscriberId: HEARTHLINE_EDITOR_ID, scopes: ["units:read"] }), {
    env: { NODE_ENV: "test", FLUX_ADMIN_SECRET: SECRET },
    store,
    now: () => NOW,
    authorizationHeader: `Bearer ${SECRET}`,
    adminCookie: null,
  });
  assert.equal(missingPepper.status, 503);
  assert.equal(((await missingPepper.json()) as { error: string }).error, "missing_token_pepper");

  const unknown = await handleAdminCreate(json({ subscriberId: "subscriber.missing", scopes: ["units:read"] }), deps(store));
  assert.equal(unknown.status, 404);
  const invalid = await handleAdminCreate(json({ subscriberId: HEARTHLINE_EDITOR_ID, scopes: ["admin:write"] }), deps(store));
  assert.equal(invalid.status, 400);
  assert.equal((await store.listAllMetadata()).length, before);

  const { result, logs } = await capture(async () => {
    const response = await handleAdminCreate(
      json({ subscriberId: HEARTHLINE_EDITOR_ID, label: "Kilnwatch reader", scopes: ["units:read"] }),
      deps(store),
    );
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    const body = (await response.json()) as {
      token: string;
      tokenMetadata: { id: string; prefix: string; last4: string; label: string; subscriberId: string; tokenHash?: string };
    };
    assert.match(body.token, /^flux_[A-Za-z0-9_-]{43}$/);
    assert.equal(body.tokenMetadata.subscriberId, HEARTHLINE_EDITOR_ID);
    assert.equal(body.tokenMetadata.label, "Kilnwatch reader");
    assert.equal(body.tokenMetadata.tokenHash, undefined);
    assert.equal(JSON.stringify(body.tokenMetadata).includes(body.token), false);
    return body;
  });
  assert.equal(logs.join("\n").includes(result.token), false);
  assert.equal(logs.join("\n").includes(SECRET), false);

  const stored = await store.findByHash(hashToken(result.token, FIXTURE_PEPPER));
  assert.equal(stored?.tokenHash, hashToken(result.token, FIXTURE_PEPPER));
  assert.equal(stored?.subscriberId, HEARTHLINE_EDITOR_ID);
  assert.equal(JSON.stringify(stored).includes(result.token), false);
  const audit = (await store.listAudit()).filter((entry) => entry.detail.via === "admin" && entry.action === "token.create");
  assert.equal(audit.length, 1);
  assert.equal(audit[0]?.actorSubscriberId, HEARTHLINE_ADMIN_ID);
  assert.equal(audit[0]?.detail.subscriberId, HEARTHLINE_EDITOR_ID);
  assert.equal(JSON.stringify(audit).includes(result.token), false);
  assert.equal(JSON.stringify(audit).includes(stored?.tokenHash ?? "missing-hash"), false);

  const view = await buildAdminView({
    env: env(),
    authorizationHeader: `Bearer ${SECRET}`,
    adminCookie: null,
    store,
    now: () => NOW,
  });
  assert.equal(view.kind, "ready");
  if (view.kind === "ready") assert.equal(JSON.stringify(view.tokens).includes(result.token), false);

  const owned = await store.listBySubscriber(HEARTHLINE_EDITOR_ID);
  assert.equal(owned.some((token) => token.id === result.tokenMetadata.id), true);

  await expectVerify(result.token, store, "units:read");
  await assert.rejects(
    () => verifyMcpBearer(bearer(result.token), { env: { ...env(), FLUX_TOKEN_PEPPER: "other-pepper" }, store, now: NOW }),
    (error: unknown) => error instanceof TokenAuthError && error.code === "unauthorized",
  );
});

test("an admin-issued token is the MCP credential and revoke rejects it", async () => {
  const store = new MemoryTokenStore();
  const recall = new MemoryRecallStore();
  const issued = await handleAdminCreate(
    json({ subscriberId: HEARTHLINE_ADMIN_ID, scopes: ["units:read"] }),
    deps(store),
  );
  assert.equal(issued.status, 200);
  const body = (await issued.json()) as { token: string; tokenMetadata: { id: string; label: string } };
  assert.equal(body.tokenMetadata.label, "MCP token");

  let network = 0;
  const fetchImpl: typeof fetch = async () => {
    network += 1;
    throw new Error("network");
  };
  const read = await rpc(body.token, store, recall, fetchImpl, {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name: "search_units", arguments: { query: "Kiln" } },
  });
  assert.equal(read.status, 200);
  const readBody = (await read.json()) as { result?: { content?: Array<{ text: string }> } };
  assert.match(readBody.result?.content?.[0]?.text ?? "", /Kiln/);
  assert.equal(network, 0);

  const denied = await rpc(body.token, store, recall, fetchImpl, {
    jsonrpc: "2.0",
    id: 2,
    method: "tools/call",
    params: { name: "send_meeting_bot", arguments: { meetingUrl: "https://meet.example.test/hearthline" } },
  });
  assert.equal(denied.status, 403);
  assert.equal(((await denied.json()) as { error: string }).error, "insufficient_scope");
  assert.equal(network, 0);

  const revoked = await handleAdminRevoke(json({ id: body.tokenMetadata.id }), {
    ...deps(store),
    authorizationHeader: null,
    adminCookie: adminSessionValue(SECRET),
  });
  assert.equal(revoked.status, 200);
  const after = await rpc(body.token, store, recall, fetchImpl, {
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "search_units", arguments: { query: "Kiln" } },
  });
  assert.equal(after.status, 401);
  assert.equal(((await after.json()) as { error: string }).error, "token_revoked");
  assert.equal(network, 0);
  assert.equal(JSON.stringify(await store.listAllMetadata()).includes(body.token), false);
});

test("the admin form shows the plaintext once and redirects invalid scopes", async () => {
  const store = new MemoryTokenStore();
  const params = new URLSearchParams();
  params.set("subscriberId", HEARTHLINE_EDITOR_ID);
  params.set("label", "Bench reader");
  params.append("scopes", "units:read");
  params.append("scopes", "entities:read");
  const response = await handleAdminCreate(form(params), deps(store));
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /text\/html/);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  const html = await response.text();
  const token = html.match(/flux_[A-Za-z0-9_-]{43}/)?.[0] ?? "";
  assert.match(token, /^flux_/);
  assert.match(html, /Copy this token now/);
  assert.match(html, /href="\/admin"/);
  assert.equal(html.includes(SECRET), false);
  assert.equal(html.includes(hashToken(token, FIXTURE_PEPPER)), false);

  const invalid = await handleAdminCreate(
    form(new URLSearchParams({ subscriberId: HEARTHLINE_EDITOR_ID })),
    deps(store),
  );
  assert.equal(invalid.status, 303);
  assert.equal(invalid.headers.get("location"), "http://127.0.0.1:3456/admin?error=invalid_request");
});

async function expectVerify(token: string, store: MemoryTokenStore, scope: "units:read") {
  const auth = await verifyMcpBearer(bearer(token), { env: env(), store, now: NOW });
  assert.equal(auth.subscriberId, HEARTHLINE_EDITOR_ID);
  assert.equal(auth.scopes.includes(scope), true);
  assert.equal(JSON.stringify(auth).includes(token), false);
}

function deps(store: MemoryTokenStore) {
  return {
    env: env(),
    store,
    now: () => NOW,
    authorizationHeader: `Bearer ${SECRET}`,
    adminCookie: null,
  };
}

function env(): NodeJS.ProcessEnv {
  return {
    NODE_ENV: "test",
    FLUX_ADMIN_SECRET: SECRET,
    FLUX_TOKEN_PEPPER: FIXTURE_PEPPER,
    FLUX_SUBSCRIPTION_ACTIVE: "true",
    RECALL_API_KEY: "recall-test-key",
    RECALL_REGION: "us-east-1",
  };
}

function json(body: unknown): Request {
  return new Request("https://enterprise-mind.local/api/admin/tokens", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(body),
  });
}

function form(body: URLSearchParams): Request {
  return new Request("http://127.0.0.1:3456/api/admin/tokens", {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      "x-forwarded-host": "127.0.0.1:3456",
      "x-forwarded-proto": "http",
    },
    body,
  });
}

function bearer(token: string): Request {
  return new Request("https://enterprise-mind.local/api/mcp", {
    headers: { authorization: `Bearer ${token}` },
  });
}

function rpc(
  token: string,
  store: MemoryTokenStore,
  recall: MemoryRecallStore,
  fetchImpl: typeof fetch,
  body: unknown,
) {
  return handleMcp(
    new Request("https://enterprise-mind.local/api/mcp", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
        accept: MCP_CLIENT_ACCEPT,
      },
      body: JSON.stringify(body),
    }),
    {
      env: env(),
      store,
      now: () => NOW,
      root: knowledge,
      fetch: fetchImpl,
      recallStore: recall,
      recall: { sleep: async () => undefined, schedule() { return undefined; } },
    },
  );
}

async function capture<T>(fn: () => Promise<T>): Promise<{ result: T; logs: string[] }> {
  const logs: string[] = [];
  const methods = ["log", "info", "warn", "error", "debug"] as const;
  const original = new Map<(typeof methods)[number], typeof console.log>();
  for (const method of methods) {
    original.set(method, console[method]);
    console[method] = (...args: unknown[]) => {
      logs.push(args.map((item) => (typeof item === "string" ? item : JSON.stringify(item))).join(" "));
    };
  }
  try {
    return { result: await fn(), logs };
  } finally {
    for (const method of methods) {
      const restore = original.get(method);
      if (restore) console[method] = restore;
    }
  }
}
