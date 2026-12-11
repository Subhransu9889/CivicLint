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

// Follow the branch responsible for the current outcome. A known condition
// only selects a branch; its fields need no correction for that reason.
export function fieldsForBlocker(entry: ReviewedRule, facts: Facts) {
  const fields = new Set<keyof Facts>();
  const { current } = entry;
  if (!entry.matched || current.review !== "confirmed" ||
      current.stage !== "application" || current.interpretation.status !== "supported")
    return fields;

  function visit(logic: Logic) {
    if ("field" in logic) fields.add(logic.field);
    else if ("children" in logic) {
      const outcome = evaluateLogic(logic, facts);
      for (const child of logic.children) {
        if (evaluateLogic(child, facts) === outcome) visit(child);
      }
    } else if (logic.op === "not") visit(logic.child);
    else if (logic.op === "if_then") {
      const condition = evaluateLogic(logic.condition, facts);
      if (condition === "UNKNOWN") visit(logic.condition);
      if (condition === "PASS") visit(logic.consequence);
    }
  }
  const logic = current.interpretation.logic;
  const outcome = evaluateLogic(logic, facts);
  if (outcome === "FAIL" || outcome === "UNKNOWN") visit(logic);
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
