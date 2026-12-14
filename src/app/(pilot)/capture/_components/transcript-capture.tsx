"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { PendingForm } from "@/components/pending-form";
import { Button, Card, CardBody, CardHeader } from "@/components/v2";
import { KILNWATCH_SAMPLE, KILNWATCH_SAMPLE_TITLE } from "@/lib/desk/sample";
import { SAMPLE_TITLE, SAMPLE_TRANSCRIPT } from "@/lib/sample";

/** v2 Transcript/document card — posts to /api/ingest (same fields as the old Ingest page). */
export function TranscriptCapture({
  allowed,
  projects,
  departments,
  signedIn,
}: {
  allowed: boolean;
  signedIn: boolean;
  projects: { id: string; name: string; departmentId: string }[];
  departments: { id: string; name: string }[];
}) {
  const [title, setTitle] = useState(SAMPLE_TITLE);
  const [content, setContent] = useState(SAMPLE_TRANSCRIPT);
  const [pasteOpen, setPasteOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      setContent(text);
      if (!title || title === SAMPLE_TITLE) setTitle(file.name.replace(/\.[^.]+$/, ""));
      setPasteOpen(true);
    };
    reader.readAsText(file);
  }

  function loadKilnwatch() {
    setTitle(KILNWATCH_SAMPLE_TITLE);
    setContent(KILNWATCH_SAMPLE);
    setPasteOpen(true);
  }

  return (
    <Card>
      <CardHeader title="Transcript or document" meta=".vtt .txt .md .docx .pdf" />
      <CardBody>
        {!signedIn ? (
          <p className="v2-notice" role="status">
            Sign in to store a transcript and extract proposals.
          </p>
        ) : null}
        {signedIn && !allowed ? (
          <p className="v2-notice" data-tone="warning" role="status">
            This role can read accepted units. Submitting transcripts is limited to reviewers and admins.
          </p>
        ) : null}

        <PendingForm action="/api/ingest" className="cap-ingest">
          <button
            type="button"
            className="v2-drop"
            onClick={() => {
              setPasteOpen(true);
              fileRef.current?.click();
            }}
            disabled={!allowed}
          >
            <svg className="v2-ic" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
            </svg>
            <span>
              Drop a file or <b className="v2-ink">paste text</b>
            </span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".txt,.vtt,.md,.json,text/plain,text/vtt,text/markdown,application/json"
            className="sr-only"
            onChange={onFile}
            tabIndex={-1}
          />

          {pasteOpen || content !== SAMPLE_TRANSCRIPT ? (
            <label style={{ display: "block", marginTop: 12 }}>
              <span className="v2-flabel">Transcript</span>
              <textarea
                className="v2-textarea"
                name="content"
                rows={8}
                required
                value={content}
                onChange={(event) => setContent(event.target.value)}
                disabled={!allowed}
              />
            </label>
          ) : (
            <input type="hidden" name="content" value={content} />
          )}

          <div className="v2-meta-grid">
            <div>
              <label className="v2-flabel" htmlFor="ingest-project">
                Project
              </label>
              <select
                id="ingest-project"
                className="v2-select"
                name="projectId"
                defaultValue={projects[0]?.id ?? ""}
                disabled={!allowed}
              >
                <option value="">Unassigned</option>
                {projects.map((project) => {
                  const department = departments.find((item) => item.id === project.departmentId);
                  return (
                    <option key={project.id} value={project.id}>
                      {department ? `${department.name} · ${project.name}` : project.name}
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label className="v2-flabel" htmlFor="ingest-title">
                Meeting title
              </label>
              <input
                id="ingest-title"
                className="v2-input"
                name="title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                autoComplete="off"
                disabled={!allowed}
              />
            </div>
            <div>
              <label className="v2-flabel" htmlFor="ingest-date">
                Meeting date
              </label>
              <input
                id="ingest-date"
                className="v2-input"
                name="capturedAt"
                type="date"
                defaultValue="2026-11-20"
                disabled={!allowed}
              />
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
              <Button type="button" size="sm" onClick={loadKilnwatch} disabled={!allowed}>
                Load Kilnwatch sample
              </Button>
              <Button type="submit" variant="primary" disabled={!allowed}>
                <span className="idle-label">Start capture</span>
                <span className="busy-label">Starting…</span>
              </Button>
            </div>
          </div>
          <input type="hidden" name="sourceSystem" value="upload" />
        </PendingForm>

        <PendingForm action="/api/desk/compile" className="stack" encType="multipart/form-data">
          <input type="hidden" name="title" value={KILNWATCH_SAMPLE_TITLE} />
          <input type="hidden" name="content" value={KILNWATCH_SAMPLE} />
          <div style={{ marginTop: 12, justifyContent: "flex-end", display: "flex" }}>
            <Button type="submit" size="sm">
              <span className="idle-label">Compile Kilnwatch (no store)</span>
              <span className="busy-label">Compiling…</span>
            </Button>
          </div>
        </PendingForm>

        <p className="v2-muted" style={{ marginTop: 12, fontSize: 12.5 }}>
          Start capture posts to the ingest API (private transcript). Compile Kilnwatch posts to the desk compile API
          (transcript discarded; proposals open on Reviews).
        </p>
      </CardBody>
    </Card>
  );
}
