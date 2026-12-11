import { requiresPdfCopy } from "../../src/features/document-parser/riverbend-format";
import { expect, it } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  compile,
  review,
} from "../../src/features/requirement-compiler/compile";
import {
  localDraft,
  sampleHash,
} from "../../src/features/requirement-compiler/local";
import { evaluateRequirement } from "../../src/features/rule-engine/evaluate";
import notice from "../../fixtures/public-notices/riverbend.json";

const source = {
  hash: sampleHash,
  pages: notice.pages.map((p) => ({
    number: p.number,
    text: p.paragraphs.join("\n").replace("15 March", "15\nMarch"),
  })),
};
it("binds the original sample labels to the exact PDF and requires a separate interpretation review", () => {
  expect(
    createHash("sha256")
      .update(readFileSync("public/samples/riverbend.pdf"))
      .digest("hex"),
  ).toBe(sampleHash);
  const entries = localDraft(source).entries;
  expect(entries).toHaveLength(3);
  for (const entry of entries) {
    expect(entry.matched).toBe(true);
    expect(evaluateRequirement(entry.current, {}, "application").outcome).toBe(
      "UNKNOWN",
    );
  }
  const doc = entries.find((e) => e.current.category === "document")!;
  expect(review(source, doc, doc.current, "confirmed").current.stage).toBe(
    "joining",
  );
});
it("invalidates confirmation on edit, preserves both versions, and rejects wrong-page or wrong-version confirmation", () => {
  const entry = localDraft(source).entries[0];
  const confirmed = review(source, entry, entry.current, "confirmed");
  const changed = review(
    source,
    confirmed,
    {
      ...entry.current,
      evidence: { page: 2, quote: entry.current.evidence.quote },
    },
    "corrected",
  );
  expect(changed.original).toEqual(entry.original);
  expect(changed.current.review).toBe("needs_review");
  expect(changed.history.map((h) => h.action)).toEqual([
    "confirmed",
    "corrected",
  ]);
  expect(changed.matched).toBe(false);
  expect(() => review(source, changed, changed.current, "confirmed")).toThrow(
    /quotation/,
  );
  expect(() =>
    review({ ...source, hash: "another" }, entry, entry.current, "confirmed"),
  ).toThrow(/original/);
});
it("keeps an unrecognized exception and image-only page unresolved", () => {
  const batch = localDraft({
    hash: "another",
    pages: [
      {
        number: 1,
        text: "Unless the board grants a waiver, attach a certificate.",
      },
      { number: 2, text: "", issue: "scanned" },
    ],
  });
  expect(batch.unreadablePages).toEqual([2]);
  expect(batch.entries[0].current.category).toBe("exception");
  expect(batch.entries[0].current.interpretation.status).toBe("unsupported");
});
it("flags contradictory bounds and assigns stable proposal IDs across response ordering", () => {
  const candidate = {
    category: "eligibility",
    severity: "mandatory",
    stage: "application",
    evidence: { page: 1, quote: "Minimum 80%." },
    interpretation: {
      status: "supported",
      logic: { op: "gte", field: "marksPercent", value: 80 },
    },
  };
  const opposite = {
    ...candidate,
    evidence: { page: 1, quote: "Maximum 70%." },
    interpretation: {
      status: "supported",
      logic: { op: "lte", field: "marksPercent", value: 70 },
    },
  };
  const rules = [candidate, opposite];
  const batch = compile(source, { rules, concerns: [] });
  expect(batch.concerns.join(" ")).toMatch(/Conflicting/);
  expect(
    compile(source, { rules: rules.reverse(), concerns: [] }).entries,
  ).toEqual(batch.entries);
});

it("limits the PDF copy check to the confirmed revised Riverbend clause", () => {
  const entry = localDraft(source).entries.find((entry) => entry.current.category === "document")!;
  const confirmed = review(source, entry, entry.current, "confirmed").current;
  expect(requiresPdfCopy(confirmed)).toBe(true);
  expect(requiresPdfCopy(entry.current)).toBe(false);
  expect(requiresPdfCopy({ ...confirmed, noticeVersion: "riverbend-sample-v1" })).toBe(false);
  expect(requiresPdfCopy({ ...confirmed, stage: "application" })).toBe(false);
  expect(requiresPdfCopy({
    ...confirmed,
    evidence: { page: 2, quote: "Selected fellows must present their original transcript at joining." },
  })).toBe(false);
});

it("retains curated imports for the original PDF without applying the newer format clause", () => {
  const oldNotice = {
    hash: "586bcb05104a5276632ea1bf719c3e0bd8da006145415dd117691133f489c7b9",
    pages: [
      source.pages[0],
      { number: 2, text: "Selected fellows must present their original transcript at joining." },
    ],
  };
  const batch = localDraft(oldNotice);
  expect(batch.entries).toHaveLength(3);
  expect(batch.entries.every((entry) => entry.matched)).toBe(true);
  const doc = batch.entries.find((entry) => entry.current.category === "document")!;
  expect(requiresPdfCopy(review(oldNotice, doc, doc.current, "confirmed").current)).toBe(false);
});
