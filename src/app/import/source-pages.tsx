import type { ParsedNotice } from "@/features/document-parser/intake";
export function SourcePages({ notice }: { notice: ParsedNotice }) {
  return (
    <>
      {notice.pages.map((page) => (
        <article
          key={page.number}
          id={`source-page-${page.number}`}
          tabIndex={-1}
          className="rounded-lg border border-border bg-white p-5"
        >
          <h3 className="mb-3 font-semibold">Page {page.number}</h3>
          <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">
            {page.issue || page.text}
          </p>
        </article>
      ))}
      <details>
        <summary>Source fingerprint</summary>
        <code className="break-all text-sm">SHA-256 {notice.hash}</code>
      </details>
    </>
  );
}
