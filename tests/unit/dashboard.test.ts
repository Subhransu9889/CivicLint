import { expect, it } from "vitest";
import { dashboardDeadline } from "../../src/features/preflight-engine/dashboard";

it("shows the source offset and treats the exact cutoff as passed", () => {
  const cutoff = "2027-03-15T17:00:00+05:30";
  const when = Date.parse(cutoff);
  expect(dashboardDeadline([cutoff, "2027-03-15T11:30:00Z"], when - 1)).toBe(
    "Due before 2027-03-15 17:00:00 UTC+05:30",
  );
  expect(dashboardDeadline([cutoff], when)).toMatch(/^Cutoff passed/);
});

it("distinguishes missing deadlines from unresolved or different cutoffs", () => {
  expect(dashboardDeadline([], 0)).toBe("No application deadline recorded");
  for (const dates of [
    [null],
    ["2027-03-15T17:00:00Z", null],
    ["2027-03-15T17:00:00Z", "2027-03-16T17:00:00Z"],
  ]) {
    expect(dashboardDeadline(dates, 0)).toBe(
      "Check deadline clauses in the review",
    );
  }
});
