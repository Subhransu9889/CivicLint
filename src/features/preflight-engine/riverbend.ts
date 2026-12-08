import notice from "../../../fixtures/public-notices/riverbend.json";
import labels from "../../../fixtures/expected-rules/riverbend.json";
import applicants from "../../../fixtures/synthetic-applicants/riverbend.json";
import { evaluateRequirement, type Outcome } from "../rule-engine/evaluate";
import {
  factsSchema,
  requirementSchema,
  type Facts,
} from "../../schemas/requirement";

export const initialFacts = factsSchema.parse(applicants[0].facts);
const rules = labels.map((label) => requirementSchema.parse(label));
const priority: Record<Outcome, number> = {
  FAIL: 0,
  UNKNOWN: 1,
  PASS: 2,
  NOT_APPLICABLE: 3,
};

export function runSample(facts: Facts) {
  const results = rules
    .map((rule) => {
      const { outcome, reason } = evaluateRequirement(
        rule,
        facts,
        "application",
      );
      return { rule, outcome, reason };
    })
    .sort((a, b) => priority[a.outcome] - priority[b.outcome]);
  const unresolved = results.filter(
    ({ rule, outcome }) =>
      rule.severity === "mandatory" &&
      (outcome === "FAIL" || outcome === "UNKNOWN"),
  ).length;
  return { facts, results, unresolved, version: notice.version };
}
export type SampleRun = ReturnType<typeof runSample>;
