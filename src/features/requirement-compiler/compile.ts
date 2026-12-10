import { z } from "zod";
import {
  confirmationFor,
  requirementSchema,
  type Requirement,
} from "../../schemas/requirement";
import type { ParsedNotice } from "../document-parser/intake";
import { evidenceMatches } from "../evidence-verifier/verify";

export const compilerVersion = "notice-compiler-v1";
export const candidateSchema = requirementSchema.pick({
  category: true,
  severity: true,
  stage: true,
  interpretation: true,
  evidence: true,
});
export type Candidate = z.infer<typeof candidateSchema>;
export const proposalsSchema = z.strictObject({
  rules: z.array(candidateSchema).max(80),
  concerns: z.array(z.string().trim().min(1).max(500)).max(40),
});
export type ReviewEntry = {
  original: Requirement;
  current: Requirement;
  matched: boolean;
  history: {
    action: "corrected" | "confirmed";
    by: "local reviewer";
    at: string;
    rule: Requirement;
  }[];
};

export function draftEntry(
  notice: ParsedNotice,
  id: string,
  candidate: Candidate,
): ReviewEntry {
  const rule = requirementSchema.parse({
    ...candidate,
    id,
    schemaVersion: 1,
    noticeVersion: notice.hash,
    review: "needs_review",
  });
  return {
    original: rule,
    current: rule,
    matched: evidenceMatches(notice, rule),
    history: [],
  };
}

export function compile(notice: ParsedNotice, output: unknown) {
  const { rules, concerns } = proposalsSchema.parse(output);
  // Ordering by source and content gives repeat runs stable IDs even if a model reorders its answer.
  const key = (c: Candidate) =>
    JSON.stringify([
      c.evidence.quote,
      c.category,
      c.stage,
      c.severity,
      c.interpretation,
    ]);
  rules.sort(
    (a, b) =>
      a.evidence.page - b.evidence.page ||
      (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0),
  );
  const entries = rules.map((rule, i) =>
    draftEntry(notice, "REQ-" + String(i + 1).padStart(3, "0"), rule),
  );
  // Only compare unconditional numeric bounds in the same stage. Contextual conflicts need review.
  for (const stage of ["application", "joining"] as const) {
    const bounds = rules
      .filter((r) => r.stage === stage && r.severity === "mandatory")
      .flatMap((r) =>
        r.interpretation.status === "supported" ? [r.interpretation.logic] : [],
      );
    const lower = Math.max(
      ...bounds.flatMap((b) =>
        b.op === "gte" ? [b.value] : b.op === "between" ? [b.min] : [],
      ),
    );
    const upper = Math.min(
      ...bounds.flatMap((b) =>
        b.op === "lte" ? [b.value] : b.op === "between" ? [b.max] : [],
      ),
    );
    if (lower > upper)
      concerns.push(
        `Conflicting mandatory score bounds at the ${stage} stage. Check their scope and exceptions together.`,
      );
  }
  return {
    entries,
    concerns,
    compilerVersion,
    schemaVersion: 1 as const,
    noticeVersion: notice.hash,
    unreadablePages: notice.pages
      .filter((p) => p.issue || !p.text.trim())
      .map((p) => p.number),
  };
}

export function review(
  notice: ParsedNotice,
  entry: ReviewEntry,
  candidate: Candidate,
  action: "corrected" | "confirmed",
): ReviewEntry {
  if (entry.current.noticeVersion !== notice.hash)
    throw new Error("Open the original notice to review this rule.");
  const current = draftEntry(notice, entry.current.id, candidate).current;
  if (action === "confirmed") {
    if (!evidenceMatches(notice, current))
      throw new Error(
        "The quotation must match the cited page before confirmation.",
      );
    const confirmation = confirmationFor(current);
    if (!confirmation)
      throw new Error("The interpretation still needs review.");
    current.review = confirmation;
  }
  return {
    ...entry,
    current,
    matched: evidenceMatches(notice, current),
    history: [
      ...entry.history,
      {
        action,
        by: "local reviewer",
        at: new Date().toISOString(),
        rule: current,
      },
    ],
  };
}
