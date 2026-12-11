"use client";

import { useState, type FormEvent } from "react";
import type { MeetDeployAccess } from "@/lib/recall/deploy-meet";
import type { InstructionSource } from "@/lib/knowledge/instructions";

const SOURCE_LABEL: Record<InstructionSource, string> = {
  canonical: "Canonical spec",
  env: "Environment variable",
  session: "Session edit",
};

export function KnowledgeInstructions({
  access,
  source,
  instructions,
  appendixPending,
}: {
  access: MeetDeployAccess;
  source: InstructionSource;
  instructions: string;
  appendixPending: boolean;
}) {
  const [draft, setDraft] = useState(instructions);
  const [activeSource, setActiveSource] = useState(source);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [tone, setTone] = useState<"success" | "danger" | "warning">("success");
  const allowed = access === "allowed";

  async function save(next: string) {
    if (!allowed || pending) return;
    setPending(true);
    setNotice(null);
    try {
      const response = await fetch("/api/desk/instructions", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ instructions: next }),
      });
      const payload = (await response.json()) as {
        message?: string;
        instructions?: string;
        source?: InstructionSource;
      };
      if (!response.ok || typeof payload.instructions !== "string" || payload.source == null) {
        setTone("danger");
        setNotice(payload.message ?? "The instructions were not saved.");
        return;
      }
      setDraft(payload.instructions);
      setActiveSource(payload.source);
      setTone("success");
      setNotice(payload.message ?? "Saved.");
    } catch {
      setTone("danger");
      setNotice("The instructions were not saved.");
    } finally {
      setPending(false);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(draft);
  }

  return (
    <section className="panel follow" aria-labelledby="instructions-heading">
      <div className="panel-heading">
        <div>
          <h2 id="instructions-heading">Knowledge unit instructions</h2>
          <p>
            {SOURCE_LABEL[activeSource]}. Flux loads this text before it breaks a transcript into units. The transcript is
            still discarded.
          </p>
        </div>
      </div>
      <form className="panel-body stack" onSubmit={onSubmit} aria-busy={pending || undefined}>
        <p className="help">
          The canonical text is the Flux Knowledge Custodian spec in{" "}
          <span className="mono">src/lib/knowledge/instructions.ts</span>. Juan&apos;s message stopped after{" "}
          <span className="mono">supersedes</span>. The frontmatter example is closed.
          {appendixPending
            ? " Paste any continuation into FLUX_KNOWLEDGE_CUSTODIAN_SPEC_APPENDIX in that file."
            : " An appendix is already appended after the spec."}
        </p>
        <label className="field">
          <span className="label">Instructions</span>
          <textarea
            name="instructions"
            rows={14}
            spellCheck={false}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            readOnly={!allowed}
          />
          <span className="help">
            A save here lasts for this server process. If an edit drops zero-retention or Source ID, Flux appends those
            rules before extraction. Set FLUX_KNOWLEDGE_UNIT_INSTRUCTIONS to replace the spec for the whole deployment.
          </span>
        </label>
        {notice ? (
          <p className="notice" data-tone={tone === "success" ? "success" : tone === "warning" ? "warning" : "danger"} role={tone === "danger" ? "alert" : "status"}>
            {notice}
          </p>
        ) : null}
        <div className="cluster">
          <button className="btn" type="submit" disabled={!allowed || pending}>
            {pending ? "Saving" : "Save for this process"}
          </button>
          <button className="btn" type="button" disabled={!allowed || pending} onClick={() => void save("")}>
            Use the canonical spec
          </button>
        </div>
      </form>
    </section>
  );
}
