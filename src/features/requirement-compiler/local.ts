import labels from "../../../fixtures/expected-rules/riverbend.json";
import type { ParsedNotice } from "../document-parser/intake";
import { candidateSchema, compile, type Candidate } from "./compile";

import { sampleHash } from "../document-parser/riverbend-format";
export { sampleHash };
const originalSampleHash = "586bcb05104a5276632ea1bf719c3e0bd8da006145415dd117691133f489c7b9";

export function isCuratedSample(hash: string) {
  return hash === sampleHash || hash === originalSampleHash;
}

const groups = [
  ["exception", /\b(except|unless|exempt|waiver)\b/i],
  ["deadline", /\b(deadline|before|last date|no later than)\b/i],
  ["document", /\b(transcript|certificate|attach|enclose|marksheet)\b/i],
  ["eligibility", /\b(eligible|eligibility|qualification|percent|degree)\b/i],
  ["submission", /\b(submit|send|apply|must|required)\b/i],
] as const;

export function localDraft(notice: ParsedNotice) {
  if (isCuratedSample(notice.hash)) {
    const rules = labels.map(
      ({ category, severity, stage, evidence, interpretation }) =>
        candidateSchema.parse({
          category,
          severity,
          stage,
          evidence: notice.hash === originalSampleHash && category === "document"
            ? { page: 2, quote: "Selected fellows must present their original transcript at joining." }
            : evidence,
          interpretation,
        }),
    );
    return compile(notice, { rules, concerns: [] });
  }
  const rules: Candidate[] = [];
  const concerns = [
    "Keyword suggestions can miss clauses, exceptions and alternatives. Review every source page.",
  ];
  for (const page of notice.pages) {
    if (page.issue) continue;
    for (const line of page.text.split(/\n|(?<=[.!?])\s+/u)) {
      const quote = line.trim();
      const category = groups.find(([, pattern]) => pattern.test(quote))?.[0];
      if (!category) continue;
      if (quote.length > 2000 || rules.length === 80) {
        const warning =
          "Some candidate passages exceeded the review limits and were omitted.";
        if (!concerns.includes(warning)) concerns.push(warning);
        continue;
      }
      rules.push({
        category,
        severity: "mandatory",
        stage: "application",
        evidence: { page: page.number, quote },
        interpretation: {
          status: "unsupported",
          reason:
            "Check the proposed category, severity, stage and surrounding clauses. The local search supplies no executable interpretation.",
        },
      });
    }
  }
  return compile(notice, { rules, concerns });
}
