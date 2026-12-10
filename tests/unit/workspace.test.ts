import {
  evaluateSaved,
  requestedFacts,
} from "../../src/features/preflight-engine/saved";
import { review } from "../../src/features/requirement-compiler/compile";
import { expect, it } from "vitest";
import {
  localDraft,
  sampleHash,
} from "../../src/features/requirement-compiler/local";
import { checkReview, createReviewSchema } from "../../src/schemas/workspace";
import original from "../../fixtures/public-notices/riverbend.json";

const notice = {
  hash: sampleHash,
  pages: original.pages.map((p) => ({
    number: p.number,
    text: p.paragraphs.join("\n"),
  })),
};
it("validates a saved snapshot and recomputes citation matches and page coverage", () => {
  const draft = localDraft(notice);
  draft.entries[0].matched = false;
  draft.unreadablePages = [1];
  const verified = checkReview(notice, draft);
  expect(verified?.entries[0].matched).toBe(true);
  expect(verified?.unreadablePages).toEqual([]);
  expect(
    createReviewSchema.safeParse({
      notice,
      batch: draft,
      title: "sample",
      revision: 0,
      ownerId: "external",
    }).success,
  ).toBe(false);
});
it("rejects mismatched versions, unsupported confirmations and duplicate rule IDs", () => {
  const draft = localDraft(notice);
  expect(checkReview({ ...notice, hash: "wrong" }, draft)).toBeNull();
  const first = structuredClone(draft.entries[0]);
  first.current = {
    ...first.current,
    review: "confirmed",
    interpretation: { status: "unsupported", reason: "Missing timezone" },
  };
  first.history = [
    {
      action: "confirmed",
      by: "local reviewer",
      at: new Date().toISOString(),
      rule: first.current,
    },
  ];
  expect(checkReview(notice, { ...draft, entries: [first] })).toBeNull();
  expect(
    checkReview(notice, {
      ...draft,
      entries: [draft.entries[0], draft.entries[0]],
    }),
  ).toBeNull();
});

it("asks only for applicable confirmed inputs and preserves unknown results", () => {
  const batch = localDraft(notice);
  expect(requestedFacts(batch.entries, {}).size).toBe(0);
  batch.entries = batch.entries.map((entry) =>
    review(notice, entry, entry.current, "confirmed"),
  );
  expect(
    [...requestedFacts(batch.entries, { route: "graduate" })].sort(),
  ).toEqual(["route", "submittedAt"]);
  expect(requestedFacts(batch.entries, {}).has("marksPercent")).toBe(true);
  batch.entries[0].matched = false;
  const run = evaluateSaved(
    batch,
    { route: "graduate" },
    4,
    "2026-12-10T00:00:00Z",
  );
  expect(run.results.map((result) => result.outcome)).toEqual([
    "UNKNOWN",
    "NOT_APPLICABLE",
    "NOT_APPLICABLE",
  ]);
  expect(run.revision).toBe(4);
});
