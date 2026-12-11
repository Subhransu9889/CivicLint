import type { Facts, Logic, Requirement } from "../../schemas/requirement";

export type Outcome = "PASS" | "FAIL" | "UNKNOWN" | "NOT_APPLICABLE";
type Result = { outcome: Outcome; reason: string };

function compare(known: boolean | undefined): Outcome {
  if (known === undefined) return "UNKNOWN";
  return known ? "PASS" : "FAIL";
}

export function evaluateLogic(rule: Logic, facts: Facts): Outcome {
  switch (rule.op) {
    case "equals":
    case "in":
      if (facts.route === undefined) return "UNKNOWN";
      return compare(
        rule.op === "equals"
          ? facts.route === rule.value
          : rule.values.includes(facts.route),
      );
    case "gte":
    case "lte":
    case "between": {
      const percent = facts.marksPercent;
      if (percent === undefined) return "UNKNOWN";
      if (rule.op === "between")
        return compare(percent >= rule.min && percent <= rule.max);
      return compare(
        rule.op === "gte" ? percent >= rule.value : percent <= rule.value,
      );
    }
    case "before":
      if (facts.submittedAt === undefined) return "UNKNOWN";
      return compare(Date.parse(facts.submittedAt) < Date.parse(rule.value));
    case "exists":
      return compare(facts.hasTranscript);
    case "all":
    case "any": {
      const applicable = rule.children
        .map((child) => evaluateLogic(child, facts))
        .filter((outcome) => outcome !== "NOT_APPLICABLE");
      if (!applicable.length) return "NOT_APPLICABLE";
      const decisive = rule.op === "all" ? "FAIL" : "PASS";
      if (applicable.includes(decisive)) return decisive;
      if (applicable.includes("UNKNOWN")) return "UNKNOWN";
      return rule.op === "all" ? "PASS" : "FAIL";
    }
    case "not": {
      const outcome = evaluateLogic(rule.child, facts);
      if (outcome === "PASS") return "FAIL";
      if (outcome === "FAIL") return "PASS";
      return outcome;
    }
    case "if_then": {
      const applies = evaluateLogic(rule.condition, facts);
      if (applies === "UNKNOWN") return "UNKNOWN";
      return applies === "PASS"
        ? evaluateLogic(rule.consequence, facts)
        : "NOT_APPLICABLE";
    }
  }
}

export function evaluateRequirement(
  rule: Requirement,
  facts: Facts,
  stage: Requirement["stage"],
): Result {
  if (rule.review === "needs_review")
    return {
      outcome: "UNKNOWN",
      reason: "Source interpretation needs review.",
    };
  if (rule.stage !== stage)
    return {
      outcome: "NOT_APPLICABLE",
      reason: "Applies at the " + rule.stage + " stage.",
    };
  if (rule.review === "source_confirmed")
    return {
      outcome: "UNKNOWN",
      reason:
        rule.category === "document"
          ? "Document wording confirmed. Check the document manually against the cited requirement."
          : "Submission wording confirmed. Check manually that you followed the instruction.",
    };
  if (rule.interpretation.status === "unsupported")
    return { outcome: "UNKNOWN", reason: rule.interpretation.reason };
  const outcome = evaluateLogic(rule.interpretation.logic, facts);
  const reasons = {
    PASS: "The supplied facts satisfy this requirement.",
    FAIL: "The supplied facts contradict this requirement.",
    UNKNOWN: "A required fact or condition is unresolved.",
    NOT_APPLICABLE: "The qualifying condition does not apply.",
  };
  return { outcome, reason: reasons[outcome] };
}
