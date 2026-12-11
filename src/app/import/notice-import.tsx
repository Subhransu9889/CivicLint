"use client";

import { SourcePages } from "./source-pages";
import { RequirementReview } from "./requirement-review";
import { useEffect, useRef, useState } from "react";
import {
  checkFile,
  IntakeError,
  limits,
  type ParsedNotice,
} from "@/features/document-parser/intake";

type Result = ParsedNotice & { name: string };

export function NoticeImport({
  accountsEnabled,
}: {
  accountsEnabled: boolean;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const active = useRef<AbortController | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  async function read(file: File) {
    active.current?.abort();
    const run = new AbortController();
    active.current = run;
    setResult(null);
    setError("");
    setStatus("Opening notice…");
    const timer = window.setTimeout(() => {
      if (run.signal.aborted) return;
      run.abort();
      setError("Reading timed out. Choose a smaller or simpler PDF.");
      setStatus("");
    }, limits.milliseconds);
    try {
      await checkFile(file);
      const { parseNotice } = await import("@/features/document-parser/parse");
      run.signal.throwIfAborted();
      const parsed = await parseNotice(file, run.signal, (n, total) =>
        setStatus(`Reading page ${n} of ${total}…`),
      );
      if (run.signal.aborted) return;
      setResult({ ...parsed, name: file.name });
      const count = parsed.pages.filter((p) => !p.issue).length;
      setStatus(`Text found on ${count} of ${parsed.pages.length} pages.`);
    } catch (cause) {
      if (run.signal.aborted) return;
      setError(
        cause instanceof IntakeError
          ? cause.message
          : "This PDF could not be read. Choose another copy.",
      );
      setStatus("");
    } finally {
      window.clearTimeout(timer);
      if (active.current === run) active.current = null;
    }
  }

  return (
    <>
      <section
        className="my-8 rounded-xl border border-dashed border-emerald bg-white p-6 sm:p-8"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const file = event.dataTransfer.files[0];
          if (file) void read(file);
        }}
      >
        <label className="block text-lg font-semibold" htmlFor="notice-file">
          Choose a public PDF
        </label>
        <p id="notice-limits" className="my-2 text-sm">
          Drop a file here or use the picker. Up to 8 MiB and 80 pages.
        </p>
        <input
          ref={picker}
          id="notice-file"
          type="file"
          accept=".pdf,application/pdf"
          aria-describedby="notice-limits"
          className="my-3 block w-full rounded-md text-sm file:mr-3 file:rounded-md file:bg-forest file:px-4 file:py-2 file:text-white focus-visible:outline-2"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void read(file);
          }}
        />
        <a className="source-link" href="/samples/riverbend.pdf" download>
          Download the fictional sample PDF
        </a>
      </section>
      <p role="status">{status}</p>
      {error && (
        <p role="alert" className="font-semibold">
          {error}
        </p>
      )}
      {result && (
        <section className="mt-5 space-y-5" aria-label="Extracted notice">
          <h2 className="break-all text-2xl font-semibold">{result.name}</h2>
          {result.pages.some((page) => page.issue) && (
            <p className="rounded-lg border border-amber-700 p-4">
              <strong>Incomplete source coverage.</strong> Check the flagged
              pages in the original notice or choose a text-based copy.
            </p>
          )}
          {result.pages.some((page) => !page.issue && page.text.trim()) ? (
            <RequirementReview
              key={result.hash}
              notice={result}
              title={result.name}
              accountsEnabled={accountsEnabled}
            />
          ) : (
            <div className="space-y-3">
              <p>Review needs readable text. Choose a PDF with selectable text to continue.</p>
              <button type="button" className="cta" onClick={() => picker.current?.click()}>
                Choose another PDF
              </button>
            </div>
          )}
          <h2 className="text-2xl font-semibold">Extracted pages</h2>
          <p>Compare this text with the original notice, including tables and images.</p>
          <SourcePages notice={result} />
        </section>
      )}
    </>
  );
}
