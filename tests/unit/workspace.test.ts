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
