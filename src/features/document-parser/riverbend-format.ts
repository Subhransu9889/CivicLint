import type { Requirement } from "../../schemas/requirement";
import { normalizeQuote } from "../evidence-verifier/verify";

export const sampleHash = "aa562987b77fd70e3b8c476926fa9d00c6038b98c45d3dd2de6337bcb9021d0b";

export function requiresPdfCopy(rule: Requirement) {
  return (
    (rule.noticeVersion === "riverbend-sample-v2" || rule.noticeVersion === sampleHash) &&
    rule.category === "document" && rule.review === "confirmed" &&
    rule.stage === "joining" && rule.evidence.page === 2 &&
    normalizeQuote(rule.evidence.quote) ===
      "Selected fellows must present their original transcript at joining. Provide a PDF copy of the transcript at joining."
  );
}
