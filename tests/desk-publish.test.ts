import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import type { DurableWrites } from "../src/lib/durable-catalog";
import { addCompilation } from "../src/lib/desk/compile";
import { approveProposal } from "../src/lib/desk/review";
import { KILNWATCH_SAMPLE } from "../src/lib/desk/sample";
import { publishApprovedDeskUnit, publishPromotedDeskUnit, type DeskPublishDeps } from "../src/lib/desk/publish";
import { approveDeskProposal, compileTranscript, deskSnapshot, promoteDeskUnit, resetDesk } from "../src/lib/desk/store";
import { emptyDesk } from "../src/lib/desk/types";
import { loadSeedEntities } from "../src/lib/ontology";
import { collectUnits } from "../src/lib/unit-index";
import { validateRepository } from "../src/lib/validate-content";

const root = path.resolve(import.meta.dirname, "..");
const now = "2026-11-26T12:00:00.000Z";
const MARKER = "unlabeled-chatter-must-not-be-stored-4419";
const spoken = `${KILNWATCH_SAMPLE}\n${MARKER} was spoken and must not be stored.`;
const quietEnv: NodeJS.ProcessEnv = { NODE_ENV: "test", LLM_ENABLED: "false" };

test("approving a proposal writes one unit, the index, and the ledger", async () => {
  const catalog = copyCatalog();
  const { decision, requirement } = await approveSample(catalog, quietDeps());
  const decisionFile = fs.readFileSync(path.join(catalog, decision.path), "utf8");
  const requirementFile = fs.readFileSync(path.join(catalog, requirement.path), "utf8");
  assert.match(decision.id, /^kilnwatch-c[a-f0-9]{8}-DEC-01$/);
  assert.match(requirement.id, /^kilnwatch-c[a-f0-9]{8}-REQ-01$/);
  assert.match(decisionFile, /scope: project/);
  assert.match(decisionFile, /source_id: source\.c[a-f0-9]{8}/);
  assert.match(decisionFile, /owner: person-role\.catalog-editor/);
  assert.match(decisionFile, /system\.kiln-ledger/);
  assert.doesNotMatch(decisionFile, /domain:/);
  assert.match(requirementFile, /acceptance_criteria:/);
  assert.equal(decisionFile.includes(MARKER), false);
  assert.equal(decisionFile.includes("Approval: required"), false);
  assert.equal(requirementFile.includes(MARKER), false);
  const ledger = fs.readFileSync(path.join(catalog, "_control/ledgers/ledger-2026.md"), "utf8");
  assert.match(ledger, new RegExp(`Processed \`${decision.sourceId}\``));
  assert.equal(ledger.split(decision.sourceId).length - 1, 1);
  assert.equal(ledger.includes(MARKER), false);
  const index = fs.readFileSync(path.join(catalog, "INDEX.md"), "utf8");
  assert.match(index, new RegExp(decision.id));
  assert.match(index, new RegExp(requirement.id));
  assert.equal(index.includes(MARKER), false);
  assert.deepEqual(validateRepository(catalog), []);
});

test("promoting a unit sets company scope on the same file", async () => {
  const catalog = copyCatalog();
  const deps = quietDeps();
  const { decision } = await approveSample(catalog, deps);
  const before = fs.readdirSync(path.join(catalog, "projects/kilnwatch/units")).sort();
  const promoted = await promoteDeskUnit(decision.id, "govern", catalog, deps);
  assert.equal(promoted.ok, true);
  if (!promoted.ok) return;
  assert.equal(promoted.value.domain, "govern");
  assert.equal(promoted.publish.mode, "working_tree");
  const sessionFile = fs.readFileSync(path.join(catalog, decision.path), "utf8");
  assert.match(sessionFile, /scope: company/);
  assert.match(sessionFile, /domain: govern/);
  assert.equal(sessionFile.includes(MARKER), false);
  const companyRoutes = fs.readFileSync(path.join(catalog, "INDEX.md"), "utf8").split("## Company routes")[1]?.split("## Unit routes")[0] ?? "";
  const govern = companyRoutes.split("`core/govern/`")[1]?.split("`core/")[0] ?? "";
  assert.match(govern, new RegExp(decision.id));

  const git = await publishPromotedDeskUnit({
    root: catalog,
    id: "kilnwatch-seed-DEC-01",
    domain: "enable",
    session: null,
    deps,
  });
  assert.equal(git.saved, true);
  assert.equal(git.path, "projects/kilnwatch/units/kilnwatch-seed-DEC-01.md");
  const seedFile = fs.readFileSync(path.join(catalog, git.path), "utf8");
  assert.match(seedFile, /scope: company/);
  assert.match(seedFile, /domain: enable/);
  assert.match(seedFile, /## Decision/);
  const after = fs.readdirSync(path.join(catalog, "projects/kilnwatch/units")).sort();
  assert.deepEqual(after, before);
  assert.deepEqual(validateRepository(catalog), []);
});

test("the same source and unit is not written twice", async () => {
  const catalog = copyCatalog();
  const deps = quietDeps();
  const { decision } = await approveSample(catalog, deps);
  const unitsDir = path.join(catalog, "projects/kilnwatch/units");
  const first = fs.readdirSync(unitsDir).sort();
  const twin = {
    ...decision,
    id: decision.id.replace(/-01$/, "-02"),
    path: decision.path.replace(/-01\.md$/, "-02.md"),
  };
  const replay = await publishApprovedDeskUnit({ root: catalog, unit: twin, deps });
  assert.equal(replay.unit.id, decision.id);
  assert.equal(replay.saved, true);
  assert.equal(fs.existsSync(path.join(catalog, twin.path)), false);

  resetDesk();
  compileTranscript(spoken, now);
  const proposal = deskSnapshot().proposals.find((item) => item.type === "DEC");
  assert.ok(proposal);
  const again = await approveDeskProposal(proposal.id, {}, now, catalog, deps);
  assert.equal(again.ok, true);
  if (!again.ok) return;
  assert.equal(again.value.id, decision.id);
  assert.deepEqual(fs.readdirSync(unitsDir).sort(), first);
  const ledger = fs.readFileSync(path.join(catalog, "_control/ledgers/ledger-2026.md"), "utf8");
  assert.equal(ledger.split(decision.sourceId).length - 1, 1);

  const promoted = await publishPromotedDeskUnit({
    root: catalog,
    id: decision.id,
    domain: "govern",
    session: again.value,
    deps,
  });
  const promotedFile = fs.readFileSync(path.join(catalog, decision.path), "utf8");
  const repeat = await publishPromotedDeskUnit({
    root: catalog,
    id: decision.id,
    domain: "govern",
    session: { ...again.value, scope: "company", domain: "govern" },
    deps,
  });
  assert.equal(repeat.saved, true);
  assert.equal(fs.readFileSync(path.join(catalog, decision.path), "utf8"), promotedFile);
  assert.equal(promoted.path, decision.path);
  assert.deepEqual(fs.readdirSync(unitsDir).sort(), first);
  resetDesk();
});

test("a read-only filesystem without a token reports that nothing was saved", async () => {
  const catalog = copyCatalog();
  const unitsDir = path.join(catalog, "projects/kilnwatch/units");
  const before = fs.readdirSync(unitsDir).sort();
  const urls: string[] = [];
  const fetchImpl: typeof fetch = async (input) => {
    urls.push(String(input));
    throw new Error("network_forbidden");
  };
  resetDesk();
  compileTranscript(spoken, now);
  const proposal = deskSnapshot().proposals.find((item) => item.type === "DEC");
  assert.ok(proposal);
  const outcome = await approveDeskProposal(proposal.id, {}, now, catalog, {
    env: quietEnv,
    fetch: fetchImpl,
    writes: readOnlyWrites(),
  });
  assert.equal(outcome.ok, false);
  if (outcome.ok) return;
  assert.equal(outcome.reason, "read_only");
  assert.equal(deskSnapshot().proposals.some((item) => item.id === proposal.id), true);
  assert.deepEqual(fs.readdirSync(unitsDir).sort(), before);
  assert.deepEqual(urls, []);

  const saved = await approveDeskProposal(proposal.id, {}, now, catalog, { env: quietEnv, fetch: fetchImpl });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  assert.equal(saved.publish.mode, "working_tree");
  assert.equal(fs.existsSync(path.join(catalog, saved.value.path)), true);
  resetDesk();
});

test("a GitHub token opens one draft pull request and does not call another host", async () => {
  const catalog = copyCatalog();
  const pulls: { draft?: boolean }[] = [];
  const blobs: string[] = [];
  const urls: string[] = [];
  const fetchImpl = githubFetch(urls, pulls, blobs);
  const drafted = draftDecision(catalog);
  const env = {
    ...quietEnv,
    FLUX_GITHUB_TOKEN: "github-test-token",
    GITHUB_REPOSITORY: "hearthline/enterprise-mind",
  };
  const published = await publishApprovedDeskUnit({
    root: catalog,
    unit: drafted,
    deps: { env, fetch: fetchImpl },
  });
  assert.equal(published.saved, true);
  assert.equal(published.mode, "pull_request");
  assert.equal(published.pullRequestUrl, "https://github.com/hearthline/enterprise-mind/pull/4");
  assert.equal(pulls.length, 1);
  assert.equal(pulls[0]?.draft, true);
  assert.equal(fs.existsSync(path.join(catalog, published.unit.path)), true);
  const stored = blobs.join("\n");
  assert.match(stored, new RegExp(published.unit.id));
  assert.match(stored, /source_id: source\.c/);
  assert.equal(stored.includes(MARKER), false);
  assert.equal(stored.includes("Approval: required"), false);
  assert.ok(urls.every((url) => url.startsWith("https://api.github.com/")));
  assert.equal(urls.some((url) => /x\.ai|openai|anthropic/i.test(url)), false);

  const readOnlyBlobs: string[] = [];
  const readOnlyPulls: { draft?: boolean }[] = [];
  const readOnlyUrls: string[] = [];
  const blocked = copyCatalog();
  const readOnlyFetch = githubFetch(readOnlyUrls, readOnlyPulls, readOnlyBlobs);
  const fromMemory = await publishApprovedDeskUnit({
    root: blocked,
    unit: drafted,
    deps: { env, fetch: readOnlyFetch, writes: readOnlyWrites() },
  });
  assert.equal(fromMemory.saved, true);
  assert.equal(fromMemory.mode, "pull_request");
  assert.equal(readOnlyPulls.length, 1);
  assert.equal(readOnlyPulls[0]?.draft, true);
  assert.equal(fs.existsSync(path.join(blocked, drafted.path)), false);
  assert.match(readOnlyBlobs.join("\n"), /domain: govern/);
  assert.equal(readOnlyBlobs.join("\n").includes(MARKER), false);
  assert.ok(readOnlyUrls.every((url) => url.startsWith("https://api.github.com/")));

  const retry = await publishApprovedDeskUnit({
    root: blocked,
    unit: drafted,
    deps: { env, fetch: readOnlyFetch, writes: readOnlyWrites() },
  });
  assert.equal(retry.saved, true);
  assert.equal(retry.pullRequestUrl, fromMemory.pullRequestUrl);
  assert.equal(readOnlyPulls.length, 1);
  assert.equal(fs.existsSync(path.join(blocked, drafted.path)), false);
});

async function approveSample(catalog: string, deps: DeskPublishDeps) {
  resetDesk();
  compileTranscript(spoken, now);
  const decisionProposal = deskSnapshot().proposals.find((item) => item.type === "DEC");
  const requirementProposal = deskSnapshot().proposals.find((item) => item.type === "REQ");
  assert.ok(decisionProposal && requirementProposal);
  const decision = await approveDeskProposal(decisionProposal.id, {}, now, catalog, deps);
  const requirement = await approveDeskProposal(requirementProposal.id, {}, now, catalog, deps);
  assert.equal(decision.ok, true);
  assert.equal(requirement.ok, true);
  if (!decision.ok || !requirement.ok) throw new Error("approval failed");
  return { decision: decision.value, requirement: requirement.value };
}

function draftDecision(catalog: string) {
  const compiled = addCompilation(emptyDesk(), spoken, now);
  const proposal = compiled.proposals.find((item) => item.type === "DEC");
  assert.ok(proposal);
  const ids = collectUnits(catalog).map((unit) => unit.id);
  const approved = approveProposal(compiled.state, proposal.id, { scope: "company", domain: "govern" }, ids, entityIds(catalog), now);
  assert.equal(approved.ok, true);
  if (!approved.ok) throw new Error("draft approval failed");
  return approved.value;
}

function entityIds(catalog: string): Set<string> {
  return new Set(loadSeedEntities(catalog).map((entity) => entity.id));
}

function quietDeps(): DeskPublishDeps {
  return { env: quietEnv, fetch: forbiddenFetch() };
}

function forbiddenFetch(): typeof fetch {
  return async (input) => {
    throw new Error(`network_forbidden ${String(input)}`);
  };
}

function readOnlyWrites(): DurableWrites {
  const fail = () => {
    const error = new Error("EROFS: read-only file system") as NodeJS.ErrnoException;
    error.code = "EROFS";
    throw error;
  };
  return { writeFileSync: fail, mkdirSync: fail, unlinkSync: fail };
}

function githubFetch(urls: string[], pulls: { draft?: boolean }[], blobs: string[]): typeof fetch {
  let branch = false;
  const pullUrl = "https://github.com/hearthline/enterprise-mind/pull/4";
  return async (input, init) => {
    const url = String(input);
    urls.push(url);
    if (!url.startsWith("https://api.github.com/")) throw new Error(`unexpected ${url}`);
    if (url.includes("/git/ref/heads/main")) return Response.json({ object: { sha: "basesha" } });
    if (url.includes("/git/ref/heads/flux/")) {
      if (!branch) return new Response("missing", { status: 404 });
      return Response.json({ object: { sha: "branchsha" } });
    }
    if (url.endsWith("/git/blobs")) {
      const body = JSON.parse(String(init?.body)) as { content?: string };
      blobs.push(body.content ?? "");
      return Response.json({ sha: `blob${blobs.length}` });
    }
    if (url.endsWith("/git/trees")) return Response.json({ sha: "treesha" });
    if (url.endsWith("/git/commits")) return Response.json({ sha: "commitsha" });
    if (url.endsWith("/git/refs")) {
      branch = true;
      return Response.json({ ref: "refs/heads/flux/desk" });
    }
    if (url.includes("/git/refs/heads/")) return Response.json({ ref: "refs/heads/flux/desk" });
    if (url.includes("/pulls?")) return Response.json(pulls.length > 0 ? [{ html_url: pullUrl, draft: true }] : []);
    if (url.endsWith("/pulls")) {
      const body = JSON.parse(String(init?.body)) as { draft?: boolean };
      pulls.push(body);
      branch = true;
      return Response.json({ html_url: pullUrl, draft: body.draft });
    }
    throw new Error(`unexpected ${url}`);
  };
}

function copyCatalog(): string {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), "flux-desk-"));
  for (const relative of ["ontology", "projects", "comps", "_control"]) {
    fs.cpSync(path.join(root, relative), path.join(dest, relative), { recursive: true });
  }
  fs.copyFileSync(path.join(root, "INDEX.md"), path.join(dest, "INDEX.md"));
  fs.mkdirSync(path.join(dest, "supabase/migrations"), { recursive: true });
  fs.copyFileSync(path.join(root, "supabase/seed_entities.sql"), path.join(dest, "supabase/seed_entities.sql"));
  fs.copyFileSync(
    path.join(root, "supabase/migrations/20261123120000_entities.sql"),
    path.join(dest, "supabase/migrations/20261123120000_entities.sql"),
  );
  return dest;
}
