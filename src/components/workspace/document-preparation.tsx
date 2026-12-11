"use client";

import { useState } from "react";
import type { Requirement } from "@/schemas/requirement";

import { hasPdfSignature } from "@/features/document-parser/intake";
import { requiresPdfCopy } from "@/features/document-parser/riverbend-format";

const reviewLabels = {
  unchecked: "Not reviewed",
  checked: "I checked the file against the notice",
  issue: "I found an issue",
} as const;
type ManualReview = keyof typeof reviewLabels;
type Selection = { name: string; status: string; review: ManualReview; token: symbol };

function selectionKey(rule: Requirement) {
  return JSON.stringify([rule.noticeVersion, rule.id, rule.evidence, rule.stage, rule.review, rule.severity, rule.interpretation]);
}

export function useDocumentPreparation(rules: Requirement[]) {
  const [selections, setSelections] = useState<Record<string, Selection | undefined>>({});
  const documents = rules.filter(
    (rule) => rule.category === "document" && rule.review !== "needs_review",
  );
  const checklist = documents.length
    ? "\nLocal document preparation\n" + documents.map((rule) => {
        const item = selections[selectionKey(rule)];
        const detail = item ? `Selected file: ${item.name}. ${item.status}` : "No file selected.";
        const review = !item || item.review === "unchecked"
          ? "Contents require manual review."
          : `Applicant review: ${reviewLabels[item.review]}.`;
        return `${rule.id} · ${rule.stage} · ${detail} ${review}`;
      }).join("\n") + "\n"
    : "";
  async function select(rule: Requirement, file?: File) {
    const key = selectionKey(rule);
    const checkPdf = requiresPdfCopy(rule);
    const item: Selection | undefined = file && {
      review: "unchecked",
      token: Symbol(),
      name: file.name.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " "),
      status: checkPdf ? "Checking PDF header…" : "Check the format manually.",
    };
    setSelections((previous) => ({ ...previous, [key]: item }));
    if (!file || !item || !checkPdf) return;
    let status: string;
    try {
      status = await hasPdfSignature(file)
        ? "PDF header found. Check that the copy opens and shows the required transcript."
        : "PDF header missing. Choose a PDF copy of the transcript.";
    } catch {
      status = "Could not read the PDF header. Choose the file again.";
    }
    // A later selection or removal takes precedence over this read.
    setSelections((previous) => previous[key]?.token === item.token
      ? { ...previous, [key]: { ...previous[key], status } }
      : previous);
  }
  function recordReview(rule: Requirement, review: ManualReview) {
    const key = selectionKey(rule);
    setSelections((previous) => {
      const item = previous[key];
      return item ? { ...previous, [key]: { ...item, review } } : previous;
    });
  }
  return { documents, selections, select, recordReview, checklist };
}

export function DocumentPreparation({ preparation, source, samePage = false }: {
  preparation: ReturnType<typeof useDocumentPreparation>;
  source: (page: number) => string;
  samePage?: boolean;
}) {
  const { documents, selections, select, recordReview } = preparation;
  if (!documents.length) return null;
  return (
    <section className="space-y-4 rounded-xl border border-border bg-white p-5" aria-labelledby="prepare-documents">
      <h2 id="prepare-documents" className="text-2xl font-semibold">Prepare your documents</h2>
      <p>Choose a file to include its name in your downloaded checklist. For the Riverbend PDF copy, CivicLint checks the first five bytes on this device. Your file selection and manual review stay in this tab and appear in the checklist download.</p>
      {documents.map((rule) => {
        const { id, evidence, stage, severity } = rule;
        const item = selections[selectionKey(rule)];
        return (
          <fieldset key={id} className="min-w-0 space-y-2">
            <legend className="font-semibold">{id} · {severity} at {stage}</legend>
            <blockquote>{evidence.quote}</blockquote>
            <a className="source-link" href={source(evidence.page)} target={samePage ? undefined : "_blank"} rel={samePage ? undefined : "noreferrer"}>Source page {evidence.page}{!samePage && " (opens in a new tab)"}</a>
            <label className="block w-fit cursor-pointer rounded-md border border-border px-3 py-2 focus-within:outline-2">Choose a file for {id}
              <input type="file" className="sr-only" onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) void select(rule, file);
                event.currentTarget.value = "";
              }} />
            </label>
            <p role="status" className="break-all">{item ? `Selected file: ${item.name}. ${item.status}` : "No file selected"}</p>
            {item && (
              <label className="block">Your manual review for {id}
                <select
                  className="block max-w-full rounded-md border border-border bg-white p-2"
                  value={item.review}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    if (value === "unchecked" || value === "checked" || value === "issue")
                      recordReview(rule, value);
                  }}
                >
                  {Object.entries(reviewLabels).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
            )}
            {item && <button type="button" className="outline" onClick={(event) => {
              event.currentTarget.closest("fieldset")?.querySelector("input")?.focus();
              void select(rule);
            }}>Remove file for {id}</button>}
          </fieldset>
        );
      })}
    </section>
  );
}
