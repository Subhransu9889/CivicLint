import { z } from "zod";
import { confirmationFor, requirementSchema } from "./requirement";
import { limits } from "../features/document-parser/intake";
import { evidenceMatches } from "../features/evidence-verifier/verify";

const fingerprint = z.string().regex(/^[a-f0-9]{64}$/);
export const noticeSchema = z
  .strictObject({
    hash: fingerprint,
    pages: z
      .array(
        z.strictObject({
          number: z.number().int().positive(),
          text: z.string().max(limits.characters),
          issue: z.string().max(500).optional(),
        }),
      )
      .min(1)
      .max(limits.pages),
  })
  .refine(
    (n) =>
      n.pages.every((p, i) => p.number === i + 1) &&
      n.pages.reduce((sum, p) => sum + p.text.length, 0) <= limits.characters,
  );
const entry = z.strictObject({
  original: requirementSchema,
  current: requirementSchema,
  matched: z.boolean(),
  history: z
    .array(
      z.strictObject({
        action: z.enum(["corrected", "confirmed"]),
        by: z.literal("local reviewer"),
        at: z.iso.datetime(),
        rule: requirementSchema,
      }),
    )
    .max(200),
});
export const batchSchema = z.strictObject({
  entries: z.array(entry).max(80),
  concerns: z.array(z.string().max(500)).max(42),
  compilerVersion: z.string().min(1).max(80),
  schemaVersion: z.literal(1),
  noticeVersion: fingerprint,
  unreadablePages: z.array(z.number().int().positive()).max(limits.pages),
});
export type ReviewBatch = z.infer<typeof batchSchema>;
export const revisionSchema = z.strictObject({
  revision: z.number().int().positive(),
});
export const createReviewSchema = z.strictObject({
  revision: z.literal(0),
  title: z.string().trim().min(1).max(255),
  notice: noticeSchema,
  batch: batchSchema,
});
export const updateReviewSchema = revisionSchema.extend({ batch: batchSchema });
export const saveSchema = z.union([createReviewSchema, updateReviewSchema]);

export function checkReview(
  notice: z.infer<typeof noticeSchema>,
  batch: ReviewBatch,
): ReviewBatch | null {
  if (
    notice.hash !== batch.noticeVersion ||
    new Set(batch.entries.map((e) => e.current.id)).size !==
      batch.entries.length
  )
    return null;
  for (const e of batch.entries) {
    if (e.original.review !== "needs_review") return null;
    for (const r of [e.original, ...e.history.map((h) => h.rule), e.current]) {
      if (r.id !== e.original.id || r.noticeVersion !== notice.hash)
        return null;
      if (
        r.review !== "needs_review" &&
        (r.review !== confirmationFor(r) || !evidenceMatches(notice, r))
      )
        return null;
    }
    if (
      e.history.some(
        (h) =>
          (h.action === "confirmed") !== (h.rule.review !== "needs_review"),
      )
    )
      return null;
    if (
      JSON.stringify(e.history.at(-1)?.rule ?? e.original) !==
      JSON.stringify(e.current)
    )
      return null;
  }
  return {
    ...batch,
    unreadablePages: notice.pages
      .filter((p) => p.issue || !p.text.trim())
      .map((p) => p.number),
    entries: batch.entries.map((e) => ({
      ...e,
      matched: evidenceMatches(notice, e.current),
    })),
  };
}
