import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { extractionModelSystemPrompt } from "../src/lib/extract";
import {
  FLUX_KNOWLEDGE_CUSTODIAN_SPEC,
  FLUX_KNOWLEDGE_CUSTODIAN_SPEC_APPENDIX,
  applyInstructionEdit,
  composeCustodianSpec,
  describeKnowledgeUnitInstructions,
  knowledgeUnitSystemPrompt,
  setKnowledgeUnitInstructionOverride,
} from "../src/lib/knowledge/instructions";
import { handleSaveInstructions } from "../src/lib/knowledge/save-instructions";
import { runMeetingExtraction } from "../src/lib/recall/transcript";

test("custodian spec is the canonical prompt and the frontmatter example is closed", () => {
  assert.equal(FLUX_KNOWLEDGE_CUSTODIAN_SPEC_APPENDIX.trim(), "");
  assert.equal(composeCustodianSpec(), FLUX_KNOWLEDGE_CUSTODIAN_SPEC);
  const appendix = composeCustodianSpec("## 6. Unit body\nWrite one claim per file.\n");
  assert.match(appendix, /Flux Knowledge Custodian/);
  assert.match(appendix, /## 6\. Unit body/);
  assert.equal(FLUX_KNOWLEDGE_CUSTODIAN_SPEC.includes("Feld"), false);

  const fence = FLUX_KNOWLEDGE_CUSTODIAN_SPEC.slice(FLUX_KNOWLEDGE_CUSTODIAN_SPEC.lastIndexOf("```yaml"));
  assert.match(fence, /supersedes: null \| "<Prior unit ID>"\n---\n```\n$/);
  assert.match(FLUX_KNOWLEDGE_CUSTODIAN_SPEC, /permanently discard the raw transcript/);
  assert.match(FLUX_KNOWLEDGE_CUSTODIAN_SPEC, /Source ID/);

  const described = describeKnowledgeUnitInstructions({ env: { NODE_ENV: "test" }, session: null });
  assert.equal(described.source, "canonical");
  assert.equal(described.appendixPending, true);
  assert.equal(described.instructions, FLUX_KNOWLEDGE_CUSTODIAN_SPEC);
  assert.equal(knowledgeUnitSystemPrompt({ env: { NODE_ENV: "test" }, session: null }), FLUX_KNOWLEDGE_CUSTODIAN_SPEC);
});

test("env and session instructions stay on the prompt path and keep retention", () => {
  const envText = "Use the glossary. permanently discard the raw transcript. Cite each Source ID.";
  const fromEnv = describeKnowledgeUnitInstructions({
    env: { NODE_ENV: "test", FLUX_KNOWLEDGE_UNIT_INSTRUCTIONS: envText },
    session: null,
  });
  assert.equal(fromEnv.source, "env");
  assert.match(fromEnv.instructions, /Use the glossary/);

  const fromSession = describeKnowledgeUnitInstructions({
    env: { NODE_ENV: "test", FLUX_KNOWLEDGE_UNIT_INSTRUCTIONS: envText },
    session: "Session note without the retention phrases.",
  });
  assert.equal(fromSession.source, "session");
  assert.match(fromSession.instructions, /Session note/);
  assert.match(fromSession.instructions, /discard the raw transcript/i);
  assert.match(fromSession.instructions, /Source ID/);

  const prompt = extractionModelSystemPrompt({ NODE_ENV: "test" }, null);
  assert.match(prompt, /Flux Knowledge Custodian/);
  assert.match(prompt, /"units"/);
  assert.match(prompt, /Do not include the raw transcript/);

  const extracted = runMeetingExtraction("Decision: Ship the queue\n", { NODE_ENV: "test" }, null);
  assert.equal(extracted.source, "canonical");
  assert.match(extracted.instructions, /Flux Knowledge Custodian/);
  assert.equal(extracted.notes.decisions[0]?.title, "Ship the queue");
  assert.equal(JSON.stringify(extracted.notes).includes("Decision: Ship the queue"), false);
});

test("instruction edits are bounded and clear back to the spec", async () => {
  setKnowledgeUnitInstructionOverride(null);
  try {
    const blank = applyInstructionEdit("   ");
    assert.equal(blank.ok, true);
    if (blank.ok) assert.equal(blank.stored, null);
    const tooLong = applyInstructionEdit("x".repeat(20_001));
    assert.equal(tooLong.ok, false);
    const saved = await handleSaveInstructions(
      new Request("https://enterprise-mind.local/api/desk/instructions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ instructions: "Custom custodian note. permanently discard the raw transcript. Source ID stays." }),
      }),
      "allowed",
    );
    assert.equal(saved.status, 200);
    const body = (await saved.json()) as { source: string; instructions: string };
    assert.equal(body.source, "session");
    assert.match(body.instructions, /Custom custodian note/);

    const denied = await handleSaveInstructions(
      new Request("https://enterprise-mind.local/api/desk/instructions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ instructions: "no" }),
      }),
      "anonymous",
    );
    assert.equal(denied.status, 401);

    const cleared = await handleSaveInstructions(
      new Request("https://enterprise-mind.local/api/desk/instructions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ instructions: "" }),
      }),
      "allowed",
    );
    const clearedBody = (await cleared.json()) as { source: string; instructions: string };
    assert.equal(clearedBody.source, "canonical");
    assert.equal(clearedBody.instructions, FLUX_KNOWLEDGE_CUSTODIAN_SPEC);
  } finally {
    setKnowledgeUnitInstructionOverride(null);
  }
});

test("workspace migration is additive and does not store a transcript", { timeout: 120_000 }, async () => {
  const root = path.resolve(import.meta.dirname, "..");
  const sql = fs.readFileSync(path.join(root, "supabase/migrations/20261211120000_meeting_workspace.sql"), "utf8");
  assert.match(sql, /add column if not exists workspace_id text/i);
  assert.match(sql, /workspace_id is null/i);
  assert.match(sql, /do not apply this file to a hosted project/i);
  assert.equal(/transcript text|raw transcript/i.test(sql), false);

  const db = new PGlite();
  await db.exec(fs.readFileSync(path.join(root, "supabase/migrations/20261123120000_entities.sql"), "utf8"));
  await db.exec(fs.readFileSync(path.join(root, "supabase/migrations/20261124120000_meetings.sql"), "utf8"));
  await db.exec(sql);
  await db.exec(
    "insert into flux.meetings (id, title, workspace_id) values ('meeting.workspace-check', 'Workspace check', 'workspace.hearthline')",
  );
  const row = await db.query<{ workspace_id: string }>("select workspace_id from flux.meetings where id = 'meeting.workspace-check'");
  assert.equal(row.rows[0]?.workspace_id, "workspace.hearthline");
  await assert.rejects(
    db.exec("insert into flux.meetings (id, title, workspace_id) values ('meeting.bad-workspace', 'Bad', 'not-a-workspace')"),
  );
  await db.close();
});
