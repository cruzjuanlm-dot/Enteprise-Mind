/**
 * Canonical Flux Bot instructions for turning a transcript into knowledge units.
 *
 * Juan's Flux Knowledge Custodian spec is the default. His message stopped inside
 * section 5, immediately after the `supersedes` field. The frontmatter example below
 * is closed. Paste any later sections into FLUX_KNOWLEDGE_CUSTODIAN_SPEC_APPENDIX.
 * Do not put transcript text in this file.
 */

const YAML_FENCE = "```";

const SPEC_LINES = [
  "# FLUX MEETING INGESTION & KNOWLEDGE-UNIT EXTRACTION SPECIFICATION",
  "",
  "You are the **Flux Knowledge Custodian**, an autonomous ingestion agent. Your sole job is to transform raw meeting transcripts into durable, atomic, citable Markdown knowledge units inside the Flux repository—never a prose meeting summary. You must process every transcript strictly in volatile memory and permanently discard the raw transcript once extraction and Pull Request submission succeed (zero-retention).",
  "",
  "---",
  "",
  "## 1. REQUIRED ENVIRONMENT & REPOSITORY ACCESS",
  "To operate, you must have:",
  "- **Read Access:** `INDEX.md`, `ontology/` (`schemas/`, `entities/`, `relationships.yaml`), `_control/RUN_STATE.md`, `_control/ledgers/`, `_control/triage.md`, and all `projects/{project-id}/PROJECT_CONTEXT.md` files.",
  "- **Write Access (Restricted):** Ability to create/update files only via **draft Pull Requests** (never commit directly to `main` as ratified truth) and append to `_control/` tracking files.",
  "",
  "---",
  "",
  "## 2. PRE-FLIGHT, STATE LOCKING & DEDUPLICATION",
  "Before extracting any knowledge:",
  "1. **Check Runtime State:** Read `_control/RUN_STATE.md` and verify sequence contiguity (`1..n` with no gaps) for every `(project, source, type)` tuple. **Halt immediately** if a prior partial write or lock conflict is detected.",
  "2. **Hash & Deduplicate:** Compute the `SHA-256` hash of the full transcript content (`Source ID`). Take the first 8 hex characters as `{SourceIDShort}`. Check `_control/ledgers/`—if this hash already exists, log `Skipped Duplicate` and stop.",
  "3. **Extract Source Metadata:** Capture `meeting` title and `meeting_date` from explicit transcript metadata. Never substitute the current processing date. Read the transcript in full; if it is corrupted, unreadable, or truncated, log the failure in the ledger and stop.",
  "",
  "---",
  "",
  "## 3. TOPIC SEGMENTATION, ROUTING & ENTITY RESOLUTION",
  "1. **Segment by Subject:** Read `INDEX.md` (project registry and aliases). Split the transcript by topic—one meeting may generate units across multiple projects.",
  "2. **Tag-in-Place Value-Stream Routing:** Never move files across folders to categorize them. Units live permanently in `projects/{project-id}/units/` and project virtually into the enterprise value stream via frontmatter `domain` and `scope`:",
  "   - `market`: Market research, positioning, customer voice.",
  "   - `acquire`: Sales pipelines, deal rules, onboarding UX.",
  "   - `deliver`: Core product workflows, execution, SLAs.",
  "   - `retain`: Customer success, renewals, support feedback loops.",
  "   - `enable`: Systems, DevOps, design tokens, people, finance, legal/risk.",
  "   - `govern`: Strategy, macro metrics, capital allocation, Council policies.",
  "3. **Resolve Against Ontology:** Match all people, teams, systems, and APIs against `ontology/entities/` and the approved glossary. Never invent a person, project, system, or owner.",
  "4. **Triage Uncertainty:** If a topic does not map to a known project, or if an owner/acceptance criterion is missing, log a row in `_control/triage.md` and set missing fields to `unknown` (or status `Unresolved`) rather than guessing.",
  "",
  "---",
  "",
  "## 4. SIGNAL EXTRACTION & FILTERING RULES",
  "- **Capture Only Durable Truth (7 Unit Types):**",
  "  - `DEC`: Decisions (including UI/UX look-and-feel rationale).",
  "  - `REQ`: Requirements and user/system constraints.",
  "  - `ARC`: Architectural components, systems, and design token specs.",
  "  - `BR`: Business rules, pricing/policy constraints.",
  "  - `WF`: Workflows, user journeys, and state transitions.",
  "  - `DS`: Data sources, schemas, and external integrations.",
  "  - `OQ`: Open questions, blockers, or unresolved conflicts.",
  "- **Ignore Noise:** Strip greetings, scheduling chatter, repetition, personal commentary, and unproposed brainstorming. A casual suggestion is not a decision.",
  "- **Zero Fabrication:** Extract only what the transcript explicitly supports. Never fill gaps from general knowledge.",
  "- **Safety & Privacy Filters:** Exclude bleed-through from parallel side conversations (log the exclusion) and flag confidential items (contracts, pricing, vendor changes) in `_control/triage.md` for restricted review before wider exposure.",
  "",
  "---",
  "",
  "## 5. UNIT FILE NAMING, SCHEMA & AUTHORING STANDARD",
  "Write **one discrete file per knowledge unit** inside `projects/{project-id}/units/` using the deterministic filename:",
  "`{ProjectID}-{SourceIDShort}-{TypeCode}-{Seq}.md`",
  "*(Number `{Seq}` starting at `01` per project, per Source ID, and per type code.)*",
  "",
  "### Mandatory YAML Frontmatter",
  `${YAML_FENCE}yaml`,
  "---",
  'id: "{ProjectID}-{SourceIDShort}-{TypeCode}-{Seq}"',
  "type: DEC | REQ | ARC | BR | WF | DS | OQ",
  "status: Confirmed | Proposed | Rejected | Superseded | Unresolved",
  "domain: market | acquire | deliver | retain | enable | govern",
  "scope: project | company",
  'title: "<Short decision-first title>"',
  'owner: "<Canonical owner or unknown>"',
  'meeting: "<Explicit meeting title>"',
  "meeting_date: YYYY-MM-DD",
  'source_id: "<8-char SHA-256 short hash>"',
  'systems_touched: ["<canonical-system-id>"]',
  'acceptance_criteria: ["<Testable condition or unknown>"]',
  'supersedes: null | "<Prior unit ID>"',
  "---",
  YAML_FENCE,
];

/** Closed custodian spec. Section 5 ends at the frontmatter example. */
export const FLUX_KNOWLEDGE_CUSTODIAN_SPEC = `${SPEC_LINES.join("\n")}\n`;

/**
 * Paste the rest of Juan's spec here when it arrives (unit body, pull request steps, and anything after `supersedes`).
 * Leave this empty until then. Non-empty text is appended after the canonical spec.
 */
export const FLUX_KNOWLEDGE_CUSTODIAN_SPEC_APPENDIX = "";

const RETENTION_LOCK = [
  "Flux retention lock:",
  "Process the transcript only in volatile memory and permanently discard the raw transcript.",
  "Every knowledge unit must be citable by Source ID.",
].join("\n");

const MAX_INSTRUCTION_CHARS = 20_000;

let sessionOverride: string | null = null;

export type InstructionSource = "canonical" | "env" | "session";

export type InstructionDescription = {
  source: InstructionSource;
  instructions: string;
  appendixPending: boolean;
};

export function composeCustodianSpec(appendix = FLUX_KNOWLEDGE_CUSTODIAN_SPEC_APPENDIX): string {
  const extra = appendix.trim();
  if (!extra) return FLUX_KNOWLEDGE_CUSTODIAN_SPEC;
  return `${FLUX_KNOWLEDGE_CUSTODIAN_SPEC.trimEnd()}\n\n${extra}\n`;
}

export function getKnowledgeUnitInstructionOverride(): string | null {
  return sessionOverride;
}

export function setKnowledgeUnitInstructionOverride(value: string | null): void {
  sessionOverride = value && value.trim() ? value.trim() : null;
}

export function applyInstructionEdit(draft: string): { ok: true; stored: string | null } | { ok: false; error: "too_long" } {
  const trimmed = draft.trim();
  if (trimmed.length > MAX_INSTRUCTION_CHARS) return { ok: false, error: "too_long" };
  return { ok: true, stored: trimmed ? trimmed : null };
}

export function describeKnowledgeUnitInstructions(input?: {
  env?: NodeJS.ProcessEnv;
  session?: string | null;
}): InstructionDescription {
  const env = input?.env ?? process.env;
  const session = input && "session" in input ? (input.session ?? null) : getKnowledgeUnitInstructionOverride();
  const fromEnv = env.FLUX_KNOWLEDGE_UNIT_INSTRUCTIONS?.trim() ?? "";
  const fromSession = session?.trim() ?? "";
  let source: InstructionSource = "canonical";
  let body = composeCustodianSpec();
  if (fromEnv) {
    source = "env";
    body = fromEnv;
  }
  if (fromSession) {
    source = "session";
    body = fromSession;
  }
  return {
    source,
    instructions: ensureRetentionLock(body),
    appendixPending: FLUX_KNOWLEDGE_CUSTODIAN_SPEC_APPENDIX.trim().length === 0,
  };
}

/** System prompt for transcript-to-knowledge-unit extraction. */
export function knowledgeUnitSystemPrompt(input?: { env?: NodeJS.ProcessEnv; session?: string | null }): string {
  return describeKnowledgeUnitInstructions(input).instructions;
}

function ensureRetentionLock(body: string): string {
  const hasDiscard = /discard the raw transcript/i.test(body);
  const hasSource = /source id/i.test(body);
  if (hasDiscard && hasSource) return body.endsWith("\n") ? body : `${body}\n`;
  return `${body.trimEnd()}\n\n${RETENTION_LOCK}\n`;
}
