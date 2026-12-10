/** Each value is a reviewed, unconditional cutoff, or null for an unresolved clause. */
export function dashboardDeadline(cutoffs: (string | null)[], now: number) {
  if (!cutoffs.length) return "No application deadline recorded";
  const [first] = cutoffs;
  if (
    !first ||
    !Number.isFinite(Date.parse(first)) ||
    cutoffs.some((value) => !value || Date.parse(value) !== Date.parse(first))
  ) {
    return "Check deadline clauses in the review";
  }
  // Retain the recorded offset and precision, including seconds at strict cutoffs.
  const timestamp = first
    .replace("T", " ")
    .replace(/(Z|[+-]\d\d:\d\d)$/, (_, zone: string) =>
      zone === "Z" ? " UTC" : " UTC" + zone,
    );
  return now < Date.parse(first)
    ? `Due before ${timestamp}`
    : `Cutoff passed · ${timestamp}`;
}
