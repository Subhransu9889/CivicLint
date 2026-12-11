import { getDocument, PasswordException, PDFWorker } from "pdfjs-dist";
import type { TextContent } from "pdfjs-dist/types/src/display/api";
import {
  IntakeError,
  limits,
  type ParsedNotice,
  type SourcePage,
} from "./intake";

export async function parseNotice(
  file: File,
  signal: AbortSignal,
  progress: (page: number, total: number) => void,
): Promise<ParsedNotice> {
  const data = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", data);
  const hash = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  signal.throwIfAborted();
  const url = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url);
  const port = new Worker(url, { type: "module" });
  const worker = PDFWorker.create({ port });
  const task = getDocument({
    data,
    worker,
    stopAtErrors: true,
    useWorkerFetch: false,
    useSystemFonts: false,
    useWasm: false,
    disableFontFace: true,
    verbosity: 0,
  });
  let rejectStopped!: (reason: Error) => void;
  const stopped = new Promise<never>((_, reject) => {
    rejectStopped = reject;
  });
  const abort = () => rejectStopped(signal.reason);
  const failed = () =>
    rejectStopped(
      new IntakeError("The PDF reader could not start. Reload and try again."),
    );
  signal.addEventListener("abort", abort, { once: true });
  port.addEventListener("error", failed);

  async function extract() {
    const doc = await task.promise;
    if (doc.numPages > limits.pages)
      throw new IntakeError("Choose a notice with 80 pages or fewer.");
    const pages: SourcePage[] = [];
    let characters = 0;
    for (let number = 1; number <= doc.numPages; number++) {
      signal.throwIfAborted();
      progress(number, doc.numPages);
      const chunks: string[] = [];
      try {
        const page = await doc.getPage(number);
        const reader: ReadableStreamDefaultReader<TextContent> = page
          .streamTextContent()
          .getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          for (const item of value.items) {
            if (!("str" in item)) continue;
            characters += item.str.length + 1;
            if (characters > limits.characters)
              throw new IntakeError(
                "This notice exceeds the extracted text limit. Choose a shorter PDF.",
              );
            // PDF.js emits word spaces inside text items. A font change can
            // split one word across items, including around a ligature.
            chunks.push(item.str);
            if (item.hasEOL) chunks.push("\n");
          }
        }
        page.cleanup();
        const text = chunks.join("").trim();
        pages.push(
          text
            ? { number, text }
            : {
                number,
                text,
                issue: "No readable text. This page may be scanned or blank.",
              },
        );
      } catch (error) {
        if (error instanceof IntakeError) throw error;
        pages.push({
          number,
          text: "",
          issue: "The reader could not extract this page.",
        });
      }
    }
    return { hash, pages };
  }
  try {
    return await Promise.race([extract(), stopped]);
  } catch (error) {
    if (error instanceof PasswordException)
      throw new IntakeError("Choose an unlocked copy of this notice.");
    throw error;
  } finally {
    signal.removeEventListener("abort", abort);
    port.removeEventListener("error", failed);
    worker.destroy();
    port.terminate();
  }
}
