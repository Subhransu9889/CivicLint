"use client";

import { useState } from "react";
import { downloadText } from "@/lib/download-text";
import type { ReviewedRule } from "@/features/preflight-engine/saved";
import {
  emailDraft,
  submissionInstructions,
  type ExportKind,
} from "@/features/preflight-engine/saved-export";

export function SavedExports({
  id,
  revision,
  title,
  entries,
  stale,
  checklist,
}: {
  id: string;
  revision: number;
  title: string;
  entries: ReviewedRule[];
  stale: boolean;
  checklist: string;
}) {
  const instructions = submissionInstructions(entries);
  const [draft, setDraft] = useState(() => emailDraft(title, entries));
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [message, setMessage] = useState("");
  async function download(kind: ExportKind) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(
        `/api/applications/${id}/exports?kind=${kind}&revision=${revision}`,
        { cache: "no-store" },
      );
      if (!response.ok) {
        if (response.status === 409) setConflict(true);
        setMessage(
          response.status === 401
            ? "Sign in again to download your files."
            : response.status === 409
              ? "The saved revision has changed. Open the latest preflight to check it before downloading."
              : "The export is unavailable. Check your connection and try again.",
        );
        return;
      }
      const text = kind === "email-draft" ? draft : await response.text();
      downloadText(`civiclint-r${revision}-${kind}.txt`, kind === "checklist" ? text + checklist : text);
    } catch {
      setMessage("Download failed. Your draft is still in this tab.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="space-y-3 rounded-xl border border-border bg-white p-5"
      aria-labelledby="export-heading"
    >
      <h2 id="export-heading" className="text-2xl font-semibold">
        Download your application files
      </h2>
      <p>
        {stale
          ? "Save and rerun preflight to export current results."
          : `Plain-text downloads for saved revision ${revision}.`}
      </p>
      <fieldset disabled={busy || stale || conflict} className="space-y-4">
        <div className="flex flex-wrap gap-3">
          <button className="outline" onClick={() => void download("report")}>
            Download readiness report
          </button>
          <button
            className="outline"
            onClick={() => void download("checklist")}
          >
            Download document checklist
          </button>
        </div>
        <h3 className="font-semibold">Submission instructions</h3>
        {instructions.length ? (
          instructions.map((line) => <blockquote key={line}>{line}</blockquote>)
        ) : (
          <p>
            No confirmed submission instructions are recorded. Check the
            original notice for the official channel.
          </p>
        )}
        <label className="block font-semibold" htmlFor="draft">
          Editable email draft
        </label>
        <p id="draft-help">
          Enter the recipient after checking the notice. Edits stay in this tab
          until you reload. Downloading saves a text file and sends no email.
        </p>
        <textarea
          className="w-full rounded-md border border-border p-3"
          id="draft"
          aria-describedby="draft-help"
          value={draft}
          maxLength={16000}
          rows={8}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button
          className="outline"
          disabled={!draft.trim()}
          onClick={() => void download("email-draft")}
        >
          Download email draft
        </button>
      </fieldset>
      <p role="status">{message}</p>
      {conflict && (
        <a className="source-link" href={`/applications/${id}/preflight`}>
          Open latest preflight
        </a>
      )}
    </section>
  );
}
