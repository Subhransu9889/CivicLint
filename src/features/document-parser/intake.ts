export const limits = {
  bytes: 8 * 1024 * 1024,
  pages: 80,
  characters: 500_000,
  milliseconds: 30_000,
};

export class IntakeError extends Error {}

export type SourcePage = { number: number; text: string; issue?: string };
export type ParsedNotice = { hash: string; pages: SourcePage[] };

export async function hasPdfSignature(file: Blob) {
  return (await file.slice(0, 5).text()) === "%PDF-";
}

export async function checkFile(file: File) {
  if (file.size > limits.bytes)
    throw new IntakeError("Choose a PDF no larger than 8 MiB.");
  if (
    !file.size ||
    (file.type &&
      !["application/pdf", "application/octet-stream"].includes(file.type))
  ) {
    throw new IntakeError("Choose a PDF notice.");
  }
  if (!(await hasPdfSignature(file))) {
    throw new IntakeError(
      "This file is missing its PDF signature. Choose a valid PDF.",
    );
  }
}
