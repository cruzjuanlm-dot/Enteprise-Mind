"use client";

import type { ReviewDiffLine, ReviewFile } from "@/lib/v2/review-fixtures";

export function DiffFileCard({
  file,
  reviewed,
  open = true,
  onToggleReviewed,
}: {
  file: ReviewFile;
  reviewed: boolean;
  open?: boolean;
  onToggleReviewed: (fileId: string, next: boolean) => void;
}) {
  return (
    <article className={`rev-fc${open ? " is-open" : ""}`}>
      <div className="rev-fch">
        <FileIcon />
        <span className="rev-fn">{file.name}</span>
        <span className="rev-folder">{file.folder}</span>
        <span className="rev-add">+{file.plus}</span>
        <span className="rev-del">−{file.minus}</span>
        <span className="rev-sp" />
        <label className="rev-rv">
          <input
            type="checkbox"
            checked={reviewed}
            onChange={(event) => onToggleReviewed(file.id, event.target.checked)}
            className="rev-rv-input"
          />
          <span className={`rev-cbx${reviewed ? " on" : ""}`} aria-hidden="true">
            {reviewed ? (
              <svg width="10" height="10" viewBox="0 0 16 16" fill="none">
                <path
                  d="M3 8.5l3 3 7-7"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : null}
          </span>
          <span className="rev-rv-label">Reviewed</span>
        </label>
      </div>
      {open && file.lines.length > 0 ? (
        <div className="rev-fcb">
          {file.lines.map((line, index) => (
            <DiffLineRow key={`${file.id}-${index}`} line={line} />
          ))}
        </div>
      ) : null}
    </article>
  );
}

function DiffLineRow({ line }: { line: ReviewDiffLine }) {
  if (line.kind === "fold") {
    return (
      <div className="rev-unch">
        <FoldIcon />
        {line.text}
      </div>
    );
  }

  const cls =
    line.kind === "add" ? "rev-dl is-add" : line.kind === "del" ? "rev-dl is-del" : "rev-dl";
  const prefix = line.kind === "add" ? "+" : line.kind === "del" ? "−" : " ";

  return (
    <div className={cls}>
      <span className="rev-n">{line.oldN ?? ""}</span>
      <span className="rev-n">{line.newN ?? ""}</span>
      <span className="rev-cd">
        {prefix} {line.text}
      </span>
    </div>
  );
}

function FileIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 1.8h8v12.4H4z" stroke="currentColor" strokeWidth="1.4" />
      <path d="M6 5h4M6 8h4M6 11h2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function FoldIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M8 1.5v4M5.5 3.5 8 6l2.5-2.5M8 14.5v-4M5.5 12.5 8 10l2.5 2.5M3 8h10"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
