import { describe, expect, it } from "vitest";
import { checkFile, limits } from "../../src/features/document-parser/intake";

describe("public notice file validation", () => {
  it("accepts the exact byte limit and a missing browser MIME type", async () => {
    const file = new File(
      ["%PDF-", new Uint8Array(limits.bytes - 5)],
      "notice.pdf",
    );
    await expect(checkFile(file)).resolves.toBeUndefined();
  });
  it("rejects an empty file and conflicting media type", async () => {
    await expect(checkFile(new File([], "empty.pdf"))).rejects.toThrow(
      "Choose a PDF",
    );
    await expect(
      checkFile(new File(["%PDF-"], "x.png", { type: "image/png" })),
    ).rejects.toThrow("Choose a PDF");
  });
});
