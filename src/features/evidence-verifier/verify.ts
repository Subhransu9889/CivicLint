import type { ParsedNotice } from "../document-parser/intake";
import type { Requirement } from "../../schemas/requirement";

export function normalizeQuote(text: string) {
  return text.normalize("NFC").replace(/\s+/gu, " ").trim();
}

export function evidenceMatches(notice: ParsedNotice, rule: Requirement) {
  const page = notice.pages.find((p) => p.number === rule.evidence.page);
  const quote = normalizeQuote(rule.evidence.quote);
  return (
    rule.noticeVersion === notice.hash &&
    !!page &&
    !page.issue &&
    !!quote &&
    normalizeQuote(page.text).includes(quote)
  );
}
