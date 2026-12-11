"use client";

import { SaveReview, type SavedReview } from "./save-review";
import { DocumentPreparation, useDocumentPreparation } from "@/components/workspace/document-preparation";
import { downloadText } from "@/lib/download-text";
import { noticeChecklist } from "@/features/preflight-engine/saved-export";
import { useState } from "react";
import type { ParsedNotice } from "@/features/document-parser/intake";
import {
  candidateSchema,
  draftEntry,
  review,
  type ReviewEntry,
} from "@/features/requirement-compiler/compile";
import { isCuratedSample, localDraft } from "@/features/requirement-compiler/local";
import { confirmationFor, type Logic } from "@/schemas/requirement";

function describe(rule: Logic): string {
  switch (rule.op) {
    case "equals":
      return "Academic route is " + rule.value;
    case "in":
      return "Academic route is one of " + rule.values.join(", ");
    case "gte":
      return `Aggregate score is at least ${rule.value}%`;
    case "lte":
      return `Aggregate score is at most ${rule.value}%`;
    case "between":
      return `Aggregate score is between ${rule.min}% and ${rule.max}% inclusive`;
    case "before":
      return "Submission is strictly before " + rule.value;
    case "exists":
      return "The applicant reports having a transcript";
    case "if_then":
      return `If (${describe(rule.condition)}), require (${describe(rule.consequence)})`;
    case "all":
    case "any":
      return `${rule.op === "all" ? "All" : "Any"} of (${rule.children.map(describe).join(", ")})`;
    case "not":
      return "Negate (" + describe(rule.child) + ")";
  }
}

const field = "block w-full rounded-md border border-border p-2";
const button = "rounded-md border border-emerald px-3 py-2 font-medium";

function RuleEditor({
  entry,
  notice,
  onChange,
}: {
  entry: ReviewEntry;
  notice: ParsedNotice;
  onChange: (entry: ReviewEntry) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const rule = entry.current;
  const confirmation = confirmationFor(rule);
  return (
    <li className="space-y-3 rounded-xl border border-border bg-white p-5">
      <h3 id={`requirement-${rule.id}`} tabIndex={-1} className="font-semibold">
        {rule.id} · {rule.category}
      </h3>
      <p>
        {rule.review === "needs_review" ? "Proposed timing and priority: " : ""}
        {rule.stage} · {rule.severity} ·{" "}
        {rule.review === "source_confirmed"
          ? "Source wording confirmed"
          : rule.review === "confirmed"
            ? "Confirmed by you"
            : "Needs review"}
      </p>
      <blockquote className="border-l-2 border-emerald pl-3">
        {rule.evidence.quote}
      </blockquote>
      <p>
        {entry.matched ? "Quote matched" : "Quote mismatch"} ·{" "}
        <a className="underline" href={`#source-page-${rule.evidence.page}`}>
          Source page {rule.evidence.page}
        </a>
      </p>
      <p>
        {rule.interpretation.status === "supported"
          ? describe(rule.interpretation.logic)
          : rule.review === "source_confirmed"
            ? rule.category === "document"
              ? "This document is listed for preparation. Check its contents manually."
              : "This instruction is available with its citation. Following it requires a manual check."
            : rule.interpretation.reason}
      </p>
      {rule.category === "document" && confirmation === "source_confirmed" &&
        entry.matched && rule.review === "needs_review" && (
          <p>Check who needs this document, its stage and priority before adding it to the checklist.</p>
        )}
      <div className="flex flex-wrap gap-2">
        <button
          className={button}
          onClick={() => {
            setError("");
            setEditing(!editing);
          }}
        >
          {editing ? "Cancel edit" : "Edit requirement"}
        </button>
        {!editing &&
          confirmation &&
          entry.matched &&
          rule.review === "needs_review" && (
            <button
              className={button}
              onClick={() => onChange(review(notice, entry, rule, "confirmed"))}
            >
              {confirmation === "source_confirmed"
                ? `Confirm ${rule.category} wording`
                : "Confirm interpretation"}
            </button>
          )}
      </div>
      {editing && (
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const values = new FormData(event.currentTarget);
            try {
              const interpretation =
                values.get("mode") === "supported"
                  ? {
                      status: "supported",
                      logic: JSON.parse(String(values.get("logic"))),
                    }
                  : { status: "unsupported", reason: values.get("reason") };
              const candidate = candidateSchema.parse({
                category: values.get("category"),
                stage: values.get("stage"),
                severity: values.get("severity"),
                evidence: {
                  page: Number(values.get("page")),
                  quote: values.get("quote"),
                },
                interpretation,
              });
              onChange(review(notice, entry, candidate, "corrected"));
              setError("");
              setEditing(false);
            } catch {
              setError(
                "Check the page, quotation and interpretation. Supported logic must use the CivicLint rule schema.",
              );
            }
          }}
        >
          {(["category", "severity", "stage"] as const).map((name) => (
            <label key={name} className="capitalize">
              {name}
              <select className={field} name={name} defaultValue={rule[name]}>
                {candidateSchema.shape[name].options.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
          ))}
          <label>
            Source page number
            <input
              className={field}
              name="page"
              type="number"
              required
              min={1}
              max={notice.pages.length}
              defaultValue={rule.evidence.page}
            />
          </label>
          <label>
            Verbatim quotation
            <textarea
              className={field}
              name="quote"
              required
              maxLength={2000}
              defaultValue={rule.evidence.quote}
            />
          </label>
          <label>
            Interpretation
            <select
              className={field}
              name="mode"
              defaultValue={rule.interpretation.status}
            >
              <option value="unsupported">Needs manual interpretation</option>
              <option value="supported">Supported rule logic</option>
            </select>
          </label>
          <label>
            Unresolved question
            <textarea
              className={field}
              name="reason"
              maxLength={500}
              defaultValue={
                rule.interpretation.status === "unsupported"
                  ? rule.interpretation.reason
                  : ""
              }
            />
          </label>
          <label>
            Supported logic (JSON)
            <textarea
              className={field}
              name="logic"
              maxLength={8000}
              defaultValue={
                rule.interpretation.status === "supported"
                  ? JSON.stringify(rule.interpretation.logic, null, 2)
                  : ""
              }
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className={button}>Save correction</button>
        </form>
      )}
      {entry.history.length > 0 && (
        <details>
          <summary>Review history ({entry.history.length})</summary>
          <p>Original proposal</p>
          <pre className="whitespace-pre-wrap break-all">
            {JSON.stringify(entry.original, null, 2)}
          </pre>
          {entry.history.map((item, i) => (
            <details key={i}>
              <summary>
                {item.action} by {item.by} · {item.at}
              </summary>
              <pre className="whitespace-pre-wrap break-all">
                {JSON.stringify(item.rule, null, 2)}
              </pre>
            </details>
          ))}
        </details>
      )}
    </li>
  );
}

export function RequirementReview({
  notice,
  title,
  accountsEnabled,
  initial,
}: {
  notice: ParsedNotice;
  title: string;
  accountsEnabled: boolean;
  initial?: SavedReview;
}) {
  const [batch, setBatch] = useState<ReturnType<typeof localDraft> | null>(
    initial?.batch ?? null,
  );
  const [adding, setAdding] = useState<"document" | "submission" | null>(null);
  const [documentsOnly, setDocumentsOnly] = useState(false);
  const documents = batch?.entries.filter(({ current }) => current.category === "document") ?? [];
  const preparation = useDocumentPreparation(documents.filter((entry) => entry.matched).map((entry) => entry.current));
  const sample = isCuratedSample(notice.hash);
  return (
    <section
      className="space-y-4 border-t border-border pt-6"
      aria-label="Requirement review"
    >
      <h2 className="text-2xl font-semibold">Review requirements</h2>
      <p>
        {sample
          ? "Inspect the hand-labeled Riverbend proposals against this PDF."
          : "Find possible clauses using a local keyword search. Check the suggested stage and severity against the notice."}{" "}
        Edits stay in this tab until you save them.
      </p>
      {!batch ? (
        <button
          type="button"
          className="cta"
          onClick={() => setBatch(localDraft(notice))}
        >
          Continue to requirements
        </button>
      ) : (
        <>
          <p aria-live="polite">
            {batch.entries.length} proposals ·{" "}
            {
              batch.entries.filter((e) => e.current.review === "confirmed")
                .length
            }{" "}
            confirmed interpretations
            {batch.entries.some(
              (e) => e.current.review === "source_confirmed",
            ) &&
              ` · ${batch.entries.filter((e) => e.current.review === "source_confirmed").length} with confirmed source wording`}
          </p>
          {batch.concerns.map((text) => (
            <p key={text}>{text}</p>
          ))}
          {batch.unreadablePages.length > 0 && (
            <p>
              Source review is incomplete on pages{" "}
              {batch.unreadablePages.join(", ")}.
            </p>
          )}
          {accountsEnabled && (
            <SaveReview
              notice={notice}
              title={title}
              batch={batch}
              initial={initial}
            />
          )}
          <div className="space-y-2">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                disabled={adding !== null}
                checked={documentsOnly}
                onChange={(event) => setDocumentsOnly(event.target.checked)}
              />
              Documents only ({documents.length})
            </label>
            {documentsOnly && (
              <p role="status">
                {documents.length
                  ? "Use the source pages to check who needs each document, its format and timing. Turn off this filter to review exceptions in other clauses."
                  : "No clauses are currently classified as documents. Check the source pages for attachments and conditions."}
              </p>
            )}
          </div>
          {!initial && documentsOnly && documents.length > 0 && !preparation.documents.length && (
            <p>Confirm a document clause against its source page to prepare a file in this tab.</p>
          )}
          {!initial && preparation.documents.length > 0 && (
            <details className="space-y-3 rounded-xl border border-border bg-white p-4">
              <summary className="cursor-pointer font-semibold">Prepare documents in this tab</summary>
              <DocumentPreparation preparation={preparation} source={(page) => `#source-page-${page}`} samePage />
            </details>
          )}
          {!initial && (
            <button
              type="button"
              className={button}
              onClick={() => downloadText(
                `civiclint-notice-${notice.hash.slice(0, 12)}-checklist.txt`,
                noticeChecklist(title, batch) + preparation.checklist,
              )}
            >
              Download notice checklist
            </button>
          )}
          <ol className="space-y-4">
            {(documentsOnly ? documents : batch.entries).map((entry) => (
              <RuleEditor
                key={entry.current.id}
                entry={entry}
                notice={notice}
                onChange={(next) => {
                  if (entry.current.category === "document") void preparation.select(entry.current);
                  setBatch({
                    ...batch,
                    entries: batch.entries.map((e) =>
                      e.current.id === next.current.id ? next : e,
                    ),
                  });
                }}
              />
            ))}
          </ol>
          {batch.entries.length < 80 && (
            <button className={button} onClick={() => setAdding(adding ? null : documentsOnly ? "document" : "submission")}>
              {adding ? "Cancel addition" : documentsOnly ? "Add a missing document clause" : "Add a missing clause"}
            </button>
          )}
          {adding && (
            <form
              className="grid gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                const page = Number(data.get("page"));
                const quote = String(data.get("quote")).trim();
                if (!quote) return;
                const entry = draftEntry(
                  notice,
                  "MAN-" + String(batch.entries.length + 1).padStart(3, "0"),
                  {
                    category: adding,
                    stage: "application",
                    severity: "mandatory",
                    evidence: { page, quote },
                    interpretation: {
                      status: "unsupported",
                      reason:
                        "Added by local reviewer. Review the category, stage, severity and interpretation.",
                    },
                  },
                );
                setBatch({ ...batch, entries: [...batch.entries, entry] });
                setAdding(null);
              }}
            >
              <label>
                Page number
                <input
                  name="page"
                  type="number"
                  min={1}
                  max={notice.pages.length}
                  defaultValue={1}
                  required
                  className={field}
                />
              </label>
              <label>
                Source quotation
                <textarea
                  name="quote"
                  maxLength={2000}
                  required
                  className={field}
                />
              </label>
              <button className={button}>Add clause for review</button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
