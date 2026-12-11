"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth/client";
import type { ParsedNotice } from "@/features/document-parser/intake";
import type { ReviewBatch } from "@/schemas/workspace";

export type SavedReview = { id: string; revision: number; batch: ReviewBatch };

export function SaveReview({
  notice,
  title,
  batch,
  initial,
}: {
  notice: ParsedNotice;
  title: string;
  batch: ReviewBatch;
  initial?: SavedReview;
}) {
  const session = authClient.useSession();
  const [id, setId] = useState(initial?.id);
  const [revision, setRevision] = useState(initial?.revision ?? 0);
  const [savedBatch, setSavedBatch] = useState(initial?.batch);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [conflict, setConflict] = useState(false);
  const pending = useRef(false);

  async function send(remove: boolean) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setMessage("");
    const destination = id ?? crypto.randomUUID();
    setId(destination);
    try {
      const payload = remove
        ? { revision }
        : revision
          ? { revision, batch }
          : {
              revision,
              title,
              notice: { hash: notice.hash, pages: notice.pages },
              batch,
            };
      const response = await fetch(`/api/applications/${destination}`, {
        method: remove ? "DELETE" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        if (response.status === 409) setConflict(true);
        const errors: Record<number, string> = {
          401: "Sign in again, then retry.",
          403: "Your account origin could not be verified.",
          404: "This saved review is unavailable.",
          409: "The saved version has changed. Open the saved review before making further changes.",
          413: "This review exceeds the 3 MiB save limit.",
          422: "The review data could not be validated.",
        };
        setMessage(
          errors[response.status] ?? "Saving changes failed. Please retry.",
        );
        return;
      }
      if (remove) {
        window.location.replace("/dashboard");
        return;
      }
      setRevision(revision + 1);
      setSavedBatch(batch);
      setMessage("Review saved.");
    } catch {
      setMessage(
        "Could not reach the workspace. Your edits are still in this tab.",
      );
    } finally {
      pending.current = false;
      setBusy(false);
      setDeleting(false);
    }
  }
  if (!session.data)
    return (
      <p>
        {session.isPending ? (
          "Checking account…"
        ) : (
          <>
            <Link
              className="underline"
              href="/sign-in"
              target="_blank"
              rel="noopener"
            >
              Sign in in a new tab
            </Link>{" "}
            to save this review. Return here to keep your edits.
          </>
        )}
      </p>
    );
  return (
    <section
      className="space-y-3 rounded-xl border border-border p-4"
      aria-label="Save review"
    >
      <p>
        Saving stores the filename, extracted public notice text, citations and
        review history in your account. The PDF file stays on your device.
      </p>
      <p>
        {revision
          ? savedBatch === batch
            ? "All review changes saved."
            : "You have unsaved review changes."
          : "This review is only in this tab."}
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <button
          className="rounded-md bg-forest px-4 py-2 text-white disabled:opacity-60"
          disabled={busy || conflict || savedBatch === batch}
          onClick={() => void send(false)}
        >
          {busy ? "Working…" : revision ? "Save changes" : "Save review"}
        </button>
        {!initial && revision > 0 && id && savedBatch === batch && !conflict && (
          <Link className="cta" href={`/applications/${id}/preflight`}>
            Continue to applicant facts and preflight
          </Link>
        )}
        {(revision > 0 || conflict) && id && (
          <a className="underline" href={`/applications/${id}`}>
            Open saved review
          </a>
        )}
        {revision > 0 && !deleting && (
          <button
            disabled={busy || conflict}
            className="underline"
            onClick={() => setDeleting(true)}
          >
            Delete review
          </button>
        )}
      </div>
      {deleting && (
        <div>
          <p>
            Delete this review, its source pages, saved answers and preflight
            results from your account?
          </p>
          <button
            className="underline mr-4"
            disabled={busy}
            onClick={() => void send(true)}
          >
            Confirm deletion
          </button>
          <button disabled={busy} onClick={() => setDeleting(false)}>
            Cancel
          </button>
        </div>
      )}
      <p aria-live="polite">{message}</p>
    </section>
  );
}
