import type { Facts, Logic } from "../../schemas/requirement";
import type { ReviewBatch } from "../../schemas/workspace";
import { evaluateLogic, evaluateRequirement } from "../rule-engine/evaluate";

export const savedEngineVersion = "application-preflight-v1";

export type ReviewedRule = Pick<
  ReviewBatch["entries"][number],
  "matched" | "current"
>;

export function requestedFacts(entries: ReviewedRule[], facts: Facts) {
  const fields = new Set<keyof Facts>();
  function visit(logic: Logic) {
    if ("field" in logic) fields.add(logic.field);
    else if ("children" in logic) logic.children.forEach(visit);
    else if (logic.op === "not") visit(logic.child);
    else if (logic.op === "if_then") {
      visit(logic.condition);
      const condition = evaluateLogic(logic.condition, facts);
      if (condition === "PASS" || condition === "UNKNOWN")
        visit(logic.consequence);
    }
  }
  for (const { current, matched } of entries) {
    if (
      matched &&
      current.review === "confirmed" &&
      current.stage === "application" &&
      current.interpretation.status === "supported"
    )
      visit(current.interpretation.logic);
  }
  return fields;
}

export function evaluateSaved(
  batch: ReviewBatch,
  facts: Facts,
  revision: number,
  evaluatedAt: string,
) {
  const results = batch.entries.map(({ current, matched }) => ({
    id: current.id,
    severity: current.severity,
    page: current.evidence.page,
    quote: current.evidence.quote,
    ...(matched
      ? evaluateRequirement(current, facts, "application")
      : {
          outcome: "UNKNOWN" as const,
          reason: "Source quotation needs review.",
        }),
  }));
  const rank = { FAIL: 0, UNKNOWN: 1, PASS: 2, NOT_APPLICABLE: 3 };
  results.sort((a, b) => rank[a.outcome] - rank[b.outcome]);
  return {
    revision,
    engine: savedEngineVersion,
    noticeVersion: batch.noticeVersion,
    evaluatedAt,
    facts,
    results,
  };
}
export type SavedRun = ReturnType<typeof evaluateSaved>;
