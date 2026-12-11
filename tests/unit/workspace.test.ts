import {
  noticeChecklist,
  renderSavedExport,
  submissionInstructions,
} from "../../src/features/preflight-engine/saved-export";
import {
  evaluateSaved,
  fieldsForBlocker,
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

it("exports source coverage, reviewed document stages and submission evidence", () => {
  const batch = localDraft(notice);
  const document = batch.entries.find(
    (e) => e.current.category === "document",
  )!;
  const confirmed = review(notice, document, document.current, "confirmed");
  batch.entries = [confirmed];
  batch.unreadablePages = [3];
  batch.concerns = ["Check the missing appendix."];
  const run = evaluateSaved(batch, {}, 5, "2026-12-10T00:00:00Z");
  const checklist = renderSavedExport("checklist", "Notice", batch, run);
  expect(checklist).toContain("At application\nNo items recorded");
  expect(checklist).toContain("At joining\nREQ-003 · Page 2:");
  expect(checklist).toContain("Transcript presence: unknown.");
  const report = renderSavedExport("report", "Notice", batch, run);
  expect(report).toContain("unreadable pages: 3");
  expect(report).toContain("Check the missing appendix.");
  expect(report).toContain("The issuing authority makes final decisions.");
  const submission = {
    ...confirmed,
    current: { ...confirmed.current, category: "submission" as const },
  };
  expect(submissionInstructions([{ ...submission, matched: false }])).toEqual(
    [],
  );
  expect(submissionInstructions([submission])).toEqual([
    expect.stringContaining(confirmed.current.evidence.quote),
  ]);
  expect(renderSavedExport("email-draft", "Notice", batch, run)).toMatch(
    /^To: \nSubject:/,
  );
});

it("confirms submission wording independently of execution and invalidates it on correction", () => {
  const quote = "Send the application through the public portal.";
  const source = { hash: "a".repeat(64), pages: [{ number: 1, text: quote }] };
  const batch = localDraft(source);
  const original = batch.entries[0];
  const confirmed = review(source, original, original.current, "confirmed");
  batch.entries = [confirmed];
  expect(confirmed.current.review).toBe("source_confirmed");
  expect(checkReview(source, batch)?.entries[0].matched).toBe(true);
  expect(submissionInstructions(batch.entries)).toEqual([
    expect.stringContaining(quote),
  ]);
  expect(
    evaluateSaved(batch, {}, 1, "2026-12-10T00:00:00Z").results[0],
  ).toMatchObject({
    outcome: "UNKNOWN",
    reason: expect.stringContaining("manually"),
  });
  const wrong = { ...source, pages: [{ number: 1, text: "Another passage." }] };
  expect(checkReview(wrong, batch)).toBeNull();
  expect(() => review(wrong, original, original.current, "confirmed")).toThrow(
    /quotation/,
  );
  const changed = review(
    source,
    confirmed,
    { ...confirmed.current, stage: "joining" },
    "corrected",
  );
  expect(changed.current.review).toBe("needs_review");
  expect(submissionInstructions([changed])).toEqual([]);
  expect(
    submissionInstructions([
      review(source, changed, changed.current, "confirmed"),
    ]),
  ).toEqual([expect.stringContaining("At joining")]);
  for (const fake of [
    { ...confirmed.current, category: "eligibility" as const },
    { ...confirmed.current, review: "confirmed" as const },
  ]) {
    expect(
      checkReview(source, {
        ...batch,
        entries: [
          {
            ...confirmed,
            current: fake,
            history: [{ ...confirmed.history[0], rule: fake }],
          },
        ],
      }),
    ).toBeNull();
  }
});

it("directs a blocker to the relevant answer or to evidence review", () => {
  const entry = localDraft(notice).entries.find((entry) => entry.current.category === "eligibility")!;
  expect([...fieldsForBlocker(entry, {})]).toEqual([]);
  const confirmed = review(notice, entry, entry.current, "confirmed");
  expect([...fieldsForBlocker(confirmed, {})]).toEqual(["route"]);
  expect([...fieldsForBlocker(confirmed, { route: "undergraduate", marksPercent: 69 })]).toEqual(["marksPercent"]);
  expect([...fieldsForBlocker(confirmed, { route: "graduate" })]).toEqual([]);
  expect([...fieldsForBlocker({ ...confirmed, matched: false }, {})]).toEqual([]);
  confirmed.current.interpretation = {
    status: "supported",
    logic: { op: "all", children: [
      { op: "exists", field: "hasTranscript" },
      { op: "not", child: { op: "equals", field: "route", value: "graduate" } },
    ] },
  };
  expect([...fieldsForBlocker(confirmed, { route: "graduate" })]).toEqual(["route"]);
  expect([...fieldsForBlocker(confirmed, { route: "undergraduate" })]).toEqual(["hasTranscript"]);
});

it("lists source-confirmed documents by stage while leaving compliance unresolved", () => {
  const quote = "Attach a certificate to the application.";
  const source = { hash: "c".repeat(64), pages: [{ number: 1, text: quote }] };
  const batch = localDraft(source);
  const proposal = batch.entries[0];
  const confirmed = review(source, proposal, proposal.current, "confirmed");
  batch.entries = [confirmed];
  expect(confirmed.current.review).toBe("source_confirmed");
  expect(checkReview(source, batch)?.entries[0].matched).toBe(true);
  expect(requestedFacts(batch.entries, {}).size).toBe(0);
  const run = evaluateSaved(batch, {}, 2, "2026-12-11T00:00:00Z");
  expect(run.results[0]).toMatchObject({ outcome: "UNKNOWN", reason: expect.stringContaining("manually") });
  const checklist = renderSavedExport("checklist", "Example", batch, run);
  expect(checklist).toContain(`At application\nREQ-001 · Page 1: “${quote}”`);
  expect(checklist).toContain("Document wording confirmed. Check the document manually.");
  const corrected = review(source, confirmed, { ...confirmed.current, stage: "joining" }, "corrected");
  expect(corrected.current.review).toBe("needs_review");
  batch.entries = [review(source, corrected, corrected.current, "confirmed")];
  expect(evaluateSaved(batch, {}, 3, run.evaluatedAt).results[0].outcome).toBe("NOT_APPLICABLE");
  expect(checkReview({ ...source, pages: [{ number: 1, text: "Other wording" }] }, batch)).toBeNull();
});

it("exports an import review with current citations and coverage before any applicant run", () => {
  const batch = localDraft(notice);
  const doc = batch.entries.find((entry) => entry.current.category === "document")!;
  const confirmed = review(notice, doc, doc.current, "confirmed");
  const citation = `${doc.current.id} · Page 2: “${doc.current.evidence.quote}”`;
  expect(noticeChecklist("notice.pdf", batch)).toContain("Awaiting requirement review\n" + citation);
  batch.entries = [confirmed];
  batch.unreadablePages = [3];
  batch.concerns = ["Check the appendix."];
  const contents = noticeChecklist("notice\ncopy.pdf", batch);
  expect(contents).toContain("notice copy.pdf\nNotice SHA-256: " + notice.hash);
  expect(contents).toContain("At joining\n" + citation + "\nmandatory");
  expect(contents).toContain("unreadable pages: 3");
  expect(contents).toContain("Check the appendix.");
  expect(contents).not.toContain("Application-stage check:");
  const wrong = review(notice, confirmed, {
    ...confirmed.current, evidence: { ...confirmed.current.evidence, page: 1 },
  }, "corrected");
  batch.entries = [wrong];
  expect(noticeChecklist("notice.pdf", batch)).toContain("Quotation does not match the cited page.");
});

it("preserves deadline and exception context in notice and saved checklists", () => {
  const deadline = "Submit before 17:00 on 15 March.";
  const exception = "Applicants are exempt from providing a transcript if selected previously.";
  const source = { hash: "e".repeat(64), pages: [{ number: 1, text: deadline + "\n" + exception }] };
  const batch = localDraft(source);
  const open = batch.entries.find((e) => e.current.category === "deadline")!;
  const exempt = batch.entries.find((e) => e.current.category === "exception")!;
  const question = "Which timezone applies to the submission cutoff?";
  batch.entries = [
    review(source, open, { ...open.current, interpretation: { status: "unsupported", reason: question } }, "corrected"),
    review(source, exempt, { ...exempt.current, evidence: { page: 2, quote: exception } }, "corrected"),
  ];
  const run = evaluateSaved(batch, {}, 1, "2026-12-11T00:00:00Z");
  for (const list of [noticeChecklist("notice.pdf", batch), renderSavedExport("checklist", "notice.pdf", batch, run)]) {
    expect(list).toContain(`Deadline · Needs review\n${open.current.id} · Page 1: “${deadline}”\nFor review: ${question}`);
    expect(list).toContain(`Exception · Needs review\n${exempt.current.id} · Page 2: “${exception}”\nQuotation does not match the cited page.`);
    expect(list).not.toContain("UTC");
  }
  const curated = localDraft(notice);
  const due = curated.entries.find((e) => e.current.category === "deadline")!;
  curated.entries = [review(notice, due, due.current, "confirmed")];
  expect(noticeChecklist("notice.pdf", curated)).toContain("Deadline · Confirmed interpretation · application");
});
