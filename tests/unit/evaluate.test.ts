import { describe, expect, it } from "vitest";
import rules from "../../fixtures/expected-rules/riverbend.json";
import notice from "../../fixtures/public-notices/riverbend.json";
import applicants from "../../fixtures/synthetic-applicants/riverbend.json";
import {
  evaluateLogic,
  evaluateRequirement,
} from "../../src/features/rule-engine/evaluate";
import {
  factsSchema,
  logicSchema,
  requirementSchema,
  type Logic,
} from "../../src/schemas/requirement";

const confirmed = rules.map((rule) => requirementSchema.parse(rule));
const missing: Logic = { op: "exists", field: "hasTranscript" };
const pass: Logic = { op: "gte", field: "marksPercent", value: 70 };
const fail: Logic = { op: "lte", field: "marksPercent", value: 69 };
const exempt: Logic = { op: "if_then", condition: fail, consequence: missing };
const facts = { marksPercent: 70 };

describe("labeled notice", () => {
  it("locates each original quote on its declared page and version", () => {
    expect(new Set(confirmed.map((rule) => rule.id)).size).toBe(
      confirmed.length,
    );
    for (const rule of confirmed) {
      expect(rule.noticeVersion).toBe(notice.version);
      expect(
        notice.pages.find((page) => page.number === rule.evidence.page)
          ?.paragraphs,
      ).toContain(rule.evidence.quote);
    }
  });
  it.each(applicants)("$label", (applicant) => {
    const facts = factsSchema.parse(applicant.facts);
    expect(
      confirmed.map(
        (rule) => evaluateRequirement(rule, facts, "application").outcome,
      ),
    ).toEqual(applicant.application);
  });
  it("distinguishes joining-stage absence from an unanswered question", () => {
    for (const [answer, outcome] of [
      [true, "PASS"],
      [false, "FAIL"],
      [undefined, "UNKNOWN"],
    ] as const) {
      expect(
        evaluateRequirement(confirmed[2], { hasTranscript: answer }, "joining")
          .outcome,
      ).toBe(outcome);
    }
  });
  it("withholds verdicts for pending review or unsupported interpretations", () => {
    expect(
      evaluateRequirement(
        { ...confirmed[0], review: "needs_review" },
        facts,
        "application",
      ).outcome,
    ).toBe("UNKNOWN");
    expect(
      evaluateRequirement(
        {
          ...confirmed[0],
          interpretation: {
            status: "unsupported",
            reason: "Conversion missing",
          },
        },
        facts,
        "application",
      ).outcome,
    ).toBe("UNKNOWN");
  });
});

describe("operator boundaries", () => {
  it.each([69.99, 70, 80, 80.01])("checks percent range at %s", (value) => {
    expect(
      evaluateLogic(
        { op: "between", field: "marksPercent", min: 70, max: 80 },
        { marksPercent: value },
      ),
    ).toBe(value >= 70 && value <= 80 ? "PASS" : "FAIL");
  });
  it("includes the upper bound and distinguishes route membership", () => {
    expect(
      evaluateLogic({ op: "lte", field: "marksPercent", value: 70 }, facts),
    ).toBe("PASS");
    const rule: Logic = { op: "in", field: "route", values: ["graduate"] };
    expect(evaluateLogic(rule, {})).toBe("UNKNOWN");
    expect(evaluateLogic(rule, { route: "undergraduate" })).toBe("FAIL");
    expect(evaluateLogic(rule, { route: "graduate" })).toBe("PASS");
  });
  it.each([
    [{ op: "all", children: [pass, missing] }, "UNKNOWN"],
    [{ op: "all", children: [fail, missing] }, "FAIL"],
    [{ op: "any", children: [pass, missing] }, "PASS"],
    [{ op: "any", children: [fail, missing] }, "UNKNOWN"],
    [{ op: "all", children: [exempt, pass] }, "PASS"],
    [{ op: "any", children: [exempt, fail] }, "FAIL"],
    [{ op: "all", children: [exempt] }, "NOT_APPLICABLE"],
    [{ op: "any", children: [exempt] }, "NOT_APPLICABLE"],
    [{ op: "not", child: missing }, "UNKNOWN"],
    [{ op: "not", child: exempt }, "NOT_APPLICABLE"],
    [{ op: "not", child: pass }, "FAIL"],
    [{ op: "not", child: fail }, "PASS"],
    [{ op: "if_then", condition: missing, consequence: pass }, "UNKNOWN"],
  ] as const)("propagates %o as %s", (input, outcome) => {
    expect(evaluateLogic(logicSchema.parse(input), facts)).toBe(outcome);
  });
});

describe("input contracts", () => {
  it.each([
    { op: "all", children: [] },
    { op: "any", children: Array(9).fill(pass) },
    { op: "execute" },
    { ...pass, field: "cgpa" },
    { ...pass, value: "70" },
    { ...pass, script: "text" },
    { op: "between", field: "marksPercent", min: 80, max: 70 },
    { op: "before", field: "submittedAt", value: "2027-03-15T17:00:00" },
    Array.from({ length: 5 }).reduce<unknown>(
      (child) => ({ op: "not", child }),
      pass,
    ),
  ])("rejects invalid logic %o", (input) =>
    expect(logicSchema.safeParse(input).success).toBe(false),
  );
  it("rejects wrong units, out-of-range facts and invalid calendar dates", () => {
    for (const input of [
      { cgpa: 8 },
      { marksPercent: 101 },
      { submittedAt: "2027-02-29T10:00:00Z" },
    ]) {
      expect(factsSchema.safeParse(input).success).toBe(false);
    }
  });
});
