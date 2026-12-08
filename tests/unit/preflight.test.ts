import { expect, it } from "vitest";
import {
  initialFacts,
  runSample,
} from "../../src/features/preflight-engine/riverbend";

it("puts a failed check before missing information and later obligations", () => {
  const first = runSample(initialFacts);
  expect(first.results.map((result) => result.outcome)).toEqual([
    "FAIL",
    "UNKNOWN",
    "NOT_APPLICABLE",
  ]);
  expect(first.unresolved).toBe(2);
  const next = runSample({
    route: "graduate",
    submittedAt: "2027-03-15T11:30:00Z",
    hasTranscript: false,
  });
  expect(next.results[0].rule.id).toBe("DUE-001");
  expect(next.unresolved).toBe(1);
  expect(first.results[0].rule.id).toBe("ELG-001");
});

it("keeps a joining-stage absence out of application blockers", () => {
  const facts = {
    ...initialFacts,
    marksPercent: 70,
    submittedAt: "2027-03-15T11:29:59Z",
    hasTranscript: false,
  };
  expect(runSample(facts).unresolved).toBe(0);
  expect(runSample(facts)).toEqual(runSample(facts));
});
