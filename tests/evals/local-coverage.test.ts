import { expect, it } from "vitest";
import corpus from "./notices.json";
import { localDraft } from "../../src/features/requirement-compiler/local";
import { evaluateRequirement } from "../../src/features/rule-engine/evaluate";

it("reports the page-and-quote retrieval baseline on two reserved synthetic notices", () => {
  let expected = 0,
    proposed = 0,
    correct = 0,
    matched = 0,
    unresolved = 0;
  for (const notice of corpus) {
    const labels = new Set(notice.labels.map((label) => JSON.stringify(label)));
    expected += labels.size;
    const { entries } = localDraft({ hash: notice.name, pages: notice.pages });
    for (const entry of entries) {
      proposed++;
      const { page, quote } = entry.current.evidence;
      if (labels.delete(JSON.stringify([page, quote]))) correct++;
      if (entry.matched) matched++;
      if (
        evaluateRequirement(entry.current, {}, "application").outcome ===
        "UNKNOWN"
      )
        unresolved++;
    }
  }
  console.info("Local English keyword search", {
    expected,
    proposed,
    correct,
    matched,
    unresolved,
  });
  expect(matched).toBe(proposed);
  expect(unresolved).toBe(proposed);
  expect(correct).toBeGreaterThan(0);
});
