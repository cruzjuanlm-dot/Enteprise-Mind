import type { DraftUnit, UnitType } from "./domain";

const MAX_UNITS = 50;

const LABELED_KIND =
  /^(?:ui screen|ui component|product spec|brand asset|dashboard artifact|org design|screen specification|design specification|design decision|pending task|open question|business rule|data source|decision|task|action|requirement|architecture|rule|workflow|procedure|risk|question|term|glossary)\s*:/i;

const FIELD_LABEL =
  /^(?:owner|dependencies|dependency|systems touched|systems|acceptance criteria|acceptance|due date|due|approval required|approval|details|body|context)\s*:/i;

const SPEAKER_LINE =
  /^(?:\[(\d{1,2}:\d{2}(?::\d{2})?)\]\s*)?(?:(\d{1,2}:\d{2}(?::\d{2})?)\s+)?([A-Za-z][A-Za-z0-9 .'-]{0,60}?)(?:\s*\(([^)]{1,40})\))?:\s+(.+)$/;

const RESERVED_SPEAKER =
  /^(?:ui screen|ui component|product spec|brand asset|dashboard artifact|org design|screen specification|design specification|design decision|pending task|open question|business rule|data source|decision|task|action|requirement|architecture|rule|workflow|procedure|risk|question|term|glossary|owner|dependencies|dependency|systems touched|systems|acceptance criteria|acceptance|due date|due|approval required|approval|details|body|context|webvtt|note)$/i;

const NOISE =
  /^(?:hi|hello|hey|good morning|good afternoon|good evening|thanks|thank you|cheers|bye|goodbye)(?:\s+\w+){0,3}[.!?]*$|^(?:yeah|yes|yep|ok|okay|sure|right|got it|sounds good|makes sense|agreed|fine|cool)[.!?]*$|can you hear me|how was your weekend|how's it going|how are you|what time is it|are you there/i;

const HEDGE = /\b(?:maybe|perhaps|might|i guess|sort of|kind of|we could|i think we could)\b/i;

const DECISION =
  /\b(?:we decided to|we've decided to|let's go with|let us go with|we're going to standardize on|we are going to standardize on|agreed\s*[—,-]+\s*we'll|agreed\s*[—,-]+\s*we will|final call is|the decision is|we'll go with|we will go with)\b/i;

const BUSINESS_RULE =
  /\b(?:never\s+(?:stack|exceed|store|ship|allow|mix)|always requires|policy is|threshold is|must not exceed|must never|may not exceed)\b/i;

const REQUIREMENT =
  /\b(?:must support|has to|needs to|we require|cannot ship without|must be able to|is required to)\b/i;

const ACTION =
  /^(?:i'll|i will)\s+(?!think\b|see\b|maybe\b)|^(?:can you)\s+(?!hear\b|see\b|repeat\b)|(?:^|\b)next step is\b|\bfollow up on\b|\b[A-Z][A-Za-z.'-]+(?:\s+[A-Z][A-Za-z.']+){0,3}\s+will\s+[a-z]/i;

const ARCHITECTURE = /\b(?:the architecture is|we'll split|we will split)\b/i;
const WORKFLOW = /\b(?:the workflow is|the process is)\b/i;
const DATA_SOURCE = /\b(?:the data source is|the source of record is)\b/i;

const OPEN_QUESTION =
  /\b(?:still need to figure out|open question on|blocked on|we don't know yet whether|we do not know yet whether|the risk is|blocker is)\b/i;

const SOCIAL_QUESTION =
  /^(?:can you hear me|how was your weekend|how's it going|how are you|what time is it|are you there|shall we start)\??$/i;

const NAMED_WILL = /\b([A-Z][A-Za-z.'-]+(?:\s+[A-Z][A-Za-z.']+){0,3})\s+will\b/;
const FIRST_PERSON = /^(?:i'll|i will)\b/i;
const ISO_DATE = /\b(\d{4}-\d{2}-\d{2})\b/;

export type ConversationalTurn = {
  index: number;
  speaker: string | null;
  role: string | null;
  timestamp: string | null;
  text: string;
};

export function extractConversationalUnits(
  text: string,
  consumed: ReadonlySet<number>,
  existing: DraftUnit[],
): DraftUnit[] {
  const turns = readTurns(text, consumed);
  const drafts: DraftUnit[] = [];
  for (const turn of turns) {
    for (const sentence of splitSentences(turn.text)) {
      if (drafts.length + existing.length >= MAX_UNITS) return drafts;
      const unit = sentenceToDraft(sentence, turn);
      if (!unit) continue;
      if (existing.some((item) => sameClaim(item, unit)) || drafts.some((item) => sameClaim(item, unit))) continue;
      drafts.push(unit);
    }
  }
  return drafts;
}

export function readTurns(text: string, consumed: ReadonlySet<number> = new Set()): ConversationalTurn[] {
  const turns: ConversationalTurn[] = [];
  let current: ConversationalTurn | null = null;
  const lines = text.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    if (consumed.has(index)) {
      current = null;
      continue;
    }
    const line = lines[index]?.trim() ?? "";
    if (!line) {
      current = null;
      continue;
    }
    if (LABELED_KIND.test(line) || FIELD_LABEL.test(line)) {
      current = null;
      continue;
    }
    const spoken = parseSpeakerLine(line);
    if (spoken) {
      current = {
        index: turns.length + 1,
        speaker: spoken.speaker,
        role: spoken.role,
        timestamp: spoken.timestamp,
        text: spoken.text,
      };
      turns.push(current);
      continue;
    }
    if (current) {
      current.text = `${current.text} ${line}`.trim();
      continue;
    }
    current = { index: turns.length + 1, speaker: null, role: null, timestamp: null, text: line };
    turns.push(current);
  }
  return turns;
}

function parseSpeakerLine(line: string): {
  speaker: string;
  role: string | null;
  timestamp: string | null;
  text: string;
} | null {
  const match = line.match(SPEAKER_LINE);
  if (!match) return null;
  const speaker = match[3]?.trim() ?? "";
  if (!speaker || RESERVED_SPEAKER.test(speaker) || LABELED_KIND.test(`${speaker}:`)) return null;
  const text = match[5]?.trim() ?? "";
  if (!text) return null;
  return {
    speaker,
    role: match[4]?.trim() || null,
    timestamp: match[1] || match[2] || null,
    text,
  };
}

function splitSentences(text: string): string[] {
  const parts = text.match(/[^.!?]+(?:[.!?]+|$)/g) ?? [text];
  return parts.map((part) => part.trim()).filter(Boolean);
}

function sentenceToDraft(sentence: string, turn: ConversationalTurn): DraftUnit | null {
  const claim = sentence.replace(/\s+/g, " ").trim();
  if (!claim || isNoise(claim)) return null;
  const unitType = classify(claim);
  if (!unitType) return null;
  const title = claim.replace(/[.]+$/, "").slice(0, 200);
  if (title.length < 12) return null;
  const owner = explicitOwner(claim, turn.speaker);
  const due = explicitDate(claim);
  return {
    unitType,
    subType: null,
    knowledgeStatus: "Proposed",
    title,
    body: claim.slice(0, 4000),
    sourceExcerpt: provenance(turn),
    ownerName: owner,
    ownerPresence: owner ? "known" : "unknown",
    dependencies: [],
    dependenciesPresence: "unknown",
    systemsTouched: [],
    systemsPresence: "unknown",
    acceptanceCriteria: null,
    acceptancePresence: "unknown",
    dueDate: due,
    duePresence: due ? "known" : "unknown",
    approvalRequired: null,
    approvalPresence: "unknown",
  };
}

function isNoise(sentence: string): boolean {
  const compact = sentence.replace(/\s+/g, " ").trim();
  if (NOISE.test(compact) || SOCIAL_QUESTION.test(compact)) return true;
  if (compact.split(" ").length < 4 && !DECISION.test(compact) && !REQUIREMENT.test(compact) && !BUSINESS_RULE.test(compact)) {
    return true;
  }
  return false;
}

function classify(sentence: string): UnitType | null {
  const hedged = HEDGE.test(sentence);
  if (DECISION.test(sentence) && !hedged) return "DEC";
  if (BUSINESS_RULE.test(sentence)) return "BR";
  if (REQUIREMENT.test(sentence) && !hedged) return "REQ";
  if (ACTION.test(sentence) && !hedged) return "REQ";
  if (ARCHITECTURE.test(sentence) && !hedged) return "ARC";
  if (WORKFLOW.test(sentence) && !hedged) return "WF";
  if (DATA_SOURCE.test(sentence) && !hedged) return "DS";
  if (OPEN_QUESTION.test(sentence)) return "OQ";
  if (sentence.endsWith("?") && isSubstantiveQuestion(sentence) && !hedged) return "OQ";
  return null;
}

function isSubstantiveQuestion(sentence: string): boolean {
  if (SOCIAL_QUESTION.test(sentence) || NOISE.test(sentence)) return false;
  const words = sentence.replace(/[?]+$/, "").trim().split(/\s+/);
  return words.length >= 6;
}

function explicitOwner(sentence: string, speaker: string | null): string | null {
  const named = sentence.match(NAMED_WILL);
  const name = named?.[1]?.trim() ?? "";
  if (name && !/^(?:We|They|It|This|That|There|Who|What)$/i.test(name)) return name.slice(0, 120);
  if (FIRST_PERSON.test(sentence) && speaker) return speaker.slice(0, 120);
  return null;
}

function explicitDate(sentence: string): string | null {
  const match = sentence.match(ISO_DATE);
  const value = match?.[1];
  if (!value) return null;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return null;
  return value;
}

function provenance(turn: ConversationalTurn): string {
  const parts = [`turn=${turn.index}`];
  if (turn.speaker) parts.unshift(`speaker=${turn.speaker}`);
  if (turn.role) parts.push(`role=${turn.role}`);
  if (turn.timestamp) parts.push(`timestamp=${turn.timestamp}`);
  return parts.join("; ").slice(0, 2000);
}

function sameClaim(left: DraftUnit, right: DraftUnit): boolean {
  const a = claimKey(left.title);
  const b = claimKey(right.title);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.length >= 18 && b.includes(a)) return true;
  if (b.length >= 18 && a.includes(b)) return true;
  return left.unitType === right.unitType && tokenOverlap(a, b) >= 0.8;
}

function claimKey(title: string): string {
  return title
    .toLowerCase()
    .replace(
      /^(?:we decided to|we've decided to|let's go with|we're going to standardize on|agreed\s*[—,-]+\s*we'll|final call is|i'll|i will|can you|next step is(?: to)?)\s+/i,
      "",
    )
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokenOverlap(left: string, right: string): number {
  const a = new Set(left.split(" ").filter((token) => token.length > 2));
  const b = new Set(right.split(" ").filter((token) => token.length > 2));
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const token of a) if (b.has(token)) shared += 1;
  return shared / Math.min(a.size, b.size);
}
