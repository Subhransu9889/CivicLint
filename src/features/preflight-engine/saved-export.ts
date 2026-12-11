import type { ReviewBatch } from "../../schemas/workspace";
import type { SavedRun, ReviewedRule } from "./saved";

export type ExportKind = "report" | "checklist" | "email-draft";

function citation({ current }: ReviewedRule) {
  return `${current.id} · Page ${current.evidence.page}: “${current.evidence.quote}”`;
}

export function submissionInstructions(entries: ReviewedRule[]) {
  return entries
    .filter(
      ({ matched, current }) =>
        matched &&
        current.review !== "needs_review" &&
        current.category === "submission",
    )
    .map(
      (entry) =>
        `${entry.current.stage === "joining" ? "At joining" : "At application"} · ${citation(entry)}`,
    );
}

export function emailDraft(title: string, entries: ReviewedRule[]) {
  const subject = title.replace(/[\r\n]+/g, " ");
  const body = submissionInstructions(
    entries.filter((entry) => entry.current.stage === "application"),
  ).length
    ? "I am writing about my application.\n\n[Add your message here.]"
    : "I am preparing my application. Could you confirm where and how I should submit it?";
  return `To: \nSubject: Application enquiry — ${subject}\n\nDear selection team,\n\n${body}\n\nThank you,\n[Your name]`;
}

export function renderSavedExport(
  kind: ExportKind,
  title: string,
  batch: ReviewBatch,
  run: SavedRun,
) {
  if (kind === "email-draft") return emailDraft(title, batch.entries);
  const lines = [
    kind === "report" ? "Application readiness report" : "Document checklist",
    title,
    `Revision ${run.revision} · Application stage · Evaluated ${run.evaluatedAt}`,
    `Notice SHA-256: ${run.noticeVersion}`,
    `Engine: ${run.engine}`,
    "",
  ];
  if (batch.unreadablePages.length)
    lines.push(
      `Manual review required for unreadable pages: ${batch.unreadablePages.join(", ")}.`,
    );
  lines.push(...batch.concerns);
  if (kind === "report") {
    if (!run.results.length)
      lines.push(
        "No requirements available. Review the source before assessing readiness.",
      );
    for (const result of run.results) {
      lines.push(
        "",
        `${result.id} · ${result.outcome} · ${result.severity}`,
        result.reason,
        `Page ${result.page}: “${result.quote}”`,
      );
    }
    if (batch.entries.some(({ current }) => current.category === "document"))
      lines.push("", "Document contents require manual review.");
    lines.push("", "The issuing authority makes final decisions.");
  } else {
    lines.push("Document presence is self-reported.");
    const documents = batch.entries.filter(
      ({ current }) => current.category === "document",
    );
    for (const stage of ["application", "joining", "unconfirmed"] as const) {
      const items = documents.filter(({ matched, current }) =>
        matched && current.review !== "needs_review"
          ? current.stage === stage
          : stage === "unconfirmed",
      );
      lines.push(
        "",
        {
          application: "At application",
          joining: "At joining",
          unconfirmed: "Awaiting requirement review",
        }[stage],
      );
      if (!items.length) lines.push("No items recorded in this group.");
      for (const entry of items) {
        const rule = entry.current;
        lines.push(citation(entry));
        if (stage === "unconfirmed") continue;
        if (rule.review === "source_confirmed")
          lines.push("Document wording confirmed. Check the document manually.");
        const check = run.results.find((result) => result.id === rule.id);
        lines.push(
          `${rule.severity} · Application-stage check: ${check?.outcome ?? "UNKNOWN"}`,
        );
        if (
          rule.interpretation.status === "supported" &&
          rule.interpretation.logic.op === "exists"
        )
          lines.push(
            `Transcript presence: ${run.facts.hasTranscript === undefined ? "unknown" : run.facts.hasTranscript ? "reported present" : "reported absent"}.`,
          );
      }
    }
  }
  return lines.join("\n") + "\n";
}
