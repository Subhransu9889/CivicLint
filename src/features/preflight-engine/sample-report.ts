import notice from "@fixtures/public-notices/riverbend.json";
import type { SampleRun } from "./riverbend";

export const titles = {
  eligibility: "Academic threshold",
  deadline: "Submission deadline",
  document: "Original transcript",
  submission: "Submission instructions",
  exception: "Exception",
};
export const statuses = {
  PASS: "Passed",
  FAIL: "Failed",
  UNKNOWN: "Unknown",
  NOT_APPLICABLE: "Not applicable",
};
export function explanation(
  { rule, outcome, reason }: SampleRun["results"][number],
  facts: SampleRun["facts"],
) {
  if (rule.category === "eligibility") {
    if (outcome === "NOT_APPLICABLE")
      return "The 70% threshold applies only to the undergraduate route.";
    if (outcome === "UNKNOWN")
      return "Enter the academic route and, for an undergraduate, the aggregate percentage.";
    return `The sample undergraduate has ${facts.marksPercent}%. The minimum is 70%.`;
  }
  if (rule.category === "deadline") {
    if (!facts.submittedAt)
      return "Enter a fictional submission time to check the 15 March cutoff.";
    return `The sample submission at ${facts.submittedAt} falls ${outcome === "PASS" ? "before" : "at or after"} the cutoff.`;
  }
  return reason;
}

export function transcriptStatus(run: SampleRun) {
  if (run.facts.hasTranscript === undefined) return "unknown";
  return run.facts.hasTranscript ? "reported present" : "reported absent";
}

export function sampleFiles(run: SampleRun, runNumber: number) {
  const header = [
    notice.title + " · Fictional sample",
    `Source: ${run.version} · Application stage · Run ${runNumber}`,
  ];
  const checklist = [
    ...header,
    "",
    ...run.results.filter(({ rule }) => rule.category === "document").map(({ rule }) =>
      [
        `${titles[rule.category]} · ${rule.severity} at ${rule.stage}`,
        `Self-reported presence: ${transcriptStatus(run)}.`,
        `${rule.id} · Page ${rule.evidence.page}: “${rule.evidence.quote}”`,
      ].join("\n"),
    ),
  ].join("\n");
  const report = [
    ...header,
    `Mandatory application checks needing attention: ${run.unresolved}`,
    "",
    ...run.results.map((result) => {
      const { rule, outcome } = result;
      return [
        `${rule.id} · ${titles[rule.category]} · ${statuses[outcome]}`,
        explanation(result, run.facts),
        `Page ${rule.evidence.page}: “${rule.evidence.quote}”`,
        "",
      ].join("\n");
    }),
    `Joining checklist · Original transcript: ${transcriptStatus(run)} (self-reported).`,
    "The sample notice specifies no submission channel or recipient.",
    "Document contents require manual review.",
    "The issuing authority makes final decisions.",
  ].join("\n");
  return { report, checklist };
}
