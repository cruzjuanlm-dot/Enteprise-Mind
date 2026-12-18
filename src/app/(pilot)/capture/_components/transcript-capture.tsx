"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { PendingForm } from "@/components/pending-form";
import { Button } from "@/components/v2";
import { KILNWATCH_SAMPLE, KILNWATCH_SAMPLE_TITLE } from "@/lib/desk/sample";
import { SAMPLE_TITLE, SAMPLE_TRANSCRIPT } from "@/lib/sample";

/** Capture intake · transcript/document — posts to /api/ingest and /api/desk/compile. */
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
    <section className="cap-box is-drop" aria-labelledby="cap-doc-title">
      <div className="cap-box-title" id="cap-doc-title">
        <svg className="v2-ic" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4">
          <path d="M8 11V3M5 6l3-3 3 3M3 13h10" />
        </svg>
        Add a transcript or document
      </div>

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
        <div className="cap-drop-hint">
          <span>Drop a .vtt, .txt, .docx or .pdf, or</span>
          <button
            type="button"
            onClick={() => {
              setPasteOpen(true);
              fileRef.current?.click();
            }}
            disabled={!allowed}
          >
            browse
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept=".txt,.vtt,.md,.json,text/plain,text/vtt,text/markdown,application/json"
          className="sr-only"
          onChange={onFile}
          tabIndex={-1}
        />

        {pasteOpen || content !== SAMPLE_TRANSCRIPT ? (
          <label className="cap-paste" style={{ display: "block" }}>
            <span className="v2-flabel">Transcript</span>
            <textarea
              className="v2-textarea"
              name="content"
              rows={6}
              required
              value={content}
              onChange={(event) => setContent(event.target.value)}
              disabled={!allowed}
            />
          </label>
        ) : (
          <input type="hidden" name="content" value={content} />
        )}

        <div className="cap-meta">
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
          <div className="cap-actions">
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

      <PendingForm action="/api/desk/compile" className="cap-compile" encType="multipart/form-data">
        <input type="hidden" name="title" value={KILNWATCH_SAMPLE_TITLE} />
        <input type="hidden" name="content" value={KILNWATCH_SAMPLE} />
        <Button type="submit" size="sm">
          <span className="idle-label">Compile Kilnwatch (no store)</span>
          <span className="busy-label">Compiling…</span>
        </Button>
      </PendingForm>
    </section>
  );
}
