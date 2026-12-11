import { z } from "zod";

const route = z.enum(["undergraduate", "graduate"]);
const percentage = z.number().min(0).max(100);
// Millisecond precision matches the evaluator's instant comparison.
const instant = z.iso
  .datetime({ offset: true })
  .refine(
    (value) => !/\.\d{4}/.test(value) && Number.isFinite(Date.parse(value)),
    "Use a valid zoned instant with at most millisecond precision.",
  );
export const factsSchema = z.strictObject({
  route: route.optional(),
  marksPercent: percentage.optional(),
  submittedAt: instant.optional(),
  // false means the applicant explicitly reports absence.
  hasTranscript: z.boolean().optional(),
});
export type Facts = z.infer<typeof factsSchema>;

const leaf = z.discriminatedUnion("op", [
  z.strictObject({
    op: z.literal("equals"),
    field: z.literal("route"),
    value: route,
  }),
  z.strictObject({
    op: z.literal("in"),
    field: z.literal("route"),
    values: z.array(route).min(1).max(2),
  }),
  z.strictObject({
    op: z.literal("gte"),
    field: z.literal("marksPercent"),
    value: percentage,
  }),
  z.strictObject({
    op: z.literal("lte"),
    field: z.literal("marksPercent"),
    value: percentage,
  }),
  z
    .strictObject({
      op: z.literal("between"),
      field: z.literal("marksPercent"),
      min: percentage,
      max: percentage,
    })
    .refine((range) => range.min <= range.max, "Reversed range"),
  z.strictObject({
    op: z.literal("before"),
    field: z.literal("submittedAt"),
    value: instant,
  }),
  z.strictObject({
    op: z.literal("exists"),
    field: z.literal("hasTranscript"),
  }),
]);

export type Logic =
  | z.infer<typeof leaf>
  | { op: "all" | "any"; children: Logic[] }
  | { op: "not"; child: Logic }
  | { op: "if_then"; condition: Logic; consequence: Logic };

// Construct a finite grammar. Inputs cannot trigger unbounded recursive parsing.
function expression(depth: number): z.ZodType<Logic> {
  if (depth === 0) return leaf;
  const child = expression(depth - 1);
  return z.discriminatedUnion("op", [
    leaf,
    z.strictObject({
      op: z.enum(["all", "any"]),
      children: z.array(child).min(1).max(8),
    }),
    z.strictObject({ op: z.literal("not"), child }),
    z.strictObject({
      op: z.literal("if_then"),
      condition: child,
      consequence: child,
    }),
  ]);
}
export const logicSchema = expression(4);
export const requirementSchema = z.strictObject({
  schemaVersion: z.literal(1),
  id: z.string().regex(/^[A-Z]{2,8}-[0-9]{3}$/),
  noticeVersion: z.string().min(1).max(100),
  category: z.enum([
    "eligibility",
    "document",
    "deadline",
    "exception",
    "submission",
  ]),
  severity: z.enum(["mandatory", "optional"]),
  stage: z.enum(["application", "joining"]),
  evidence: z.strictObject({
    page: z.number().int().positive(),
    quote: z
      .string()
      .max(2000)
      .refine((text) => text.trim().length > 0, "Missing source quote"),
  }),
  review: z.enum(["confirmed", "source_confirmed", "needs_review"]),
  interpretation: z.discriminatedUnion("status", [
    z.strictObject({ status: z.literal("supported"), logic: logicSchema }),
    z.strictObject({
      status: z.literal("unsupported"),
      reason: z.string().min(1).max(500),
    }),
  ]),
});
export type Requirement = z.infer<typeof requirementSchema>;

export function confirmationFor(rule: Requirement) {
  if (rule.interpretation.status === "supported") return "confirmed";
  return rule.category === "submission" || rule.category === "document"
    ? "source_confirmed"
    : null;
}
