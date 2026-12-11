import { expect, type Page } from "@playwright/test";

export async function checkDocumentPreparation(page: Page, saved: boolean) {
  const section = page.getByRole("region", { name: "Prepare your documents" });
  const picker = section.getByLabel(/Choose a file/);
  const name = "synthetic-local-transcript.pdf";
  const buffer = Buffer.from("fixture-only-private-document-marker");
  const leaks: string[] = [];
  page.on("request", (request) => {
    const payload = request.url() + (request.postDataBuffer()?.toString() ?? "");
    if ([name, buffer.toString(), buffer.toString("base64")].some((marker) => payload.includes(marker))) {
      leaks.push(request.method());
    }
  });
  await expect(section).toContainText("mandatory at joining");
  await expect(section.getByRole("link")).toHaveAttribute("href", /#(?:source-)?page-2$/);
  await picker.setInputFiles({ name, mimeType: "application/pdf", buffer });
  await expect(section.getByRole("status")).toContainText("PDF header missing");
  const rerun = page.getByRole("button", { name: saved ? "Save facts and run preflight" : "Rerun preflight" });
  const download = page.getByRole("button", { name: saved ? "Download document checklist" : "Download checklist" });
  async function checklist() {
    const pending = page.waitForEvent("download");
    await download.click();
    const stream = await (await pending).createReadStream();
    if (!stream) throw new Error("Checklist stream unavailable.");
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk);
    return Buffer.concat(chunks).toString();
  }
  const review = section.getByLabel(/Your manual review/);
  await expect(review).toHaveValue("unchecked");
  await review.selectOption("issue");
  await rerun.click();
  await expect(review).toHaveValue("issue");
  const selected = await checklist();
  expect(selected).toContain("Selected file: " + name);
  expect(selected).toContain("PDF header missing");
  expect(selected).toContain("Applicant review: I found an issue.");
  expect(selected).not.toContain(buffer.toString());
  await picker.setInputFiles({ name, mimeType: "application/pdf", buffer: Buffer.concat([Buffer.from("%PDF-"), buffer]) });
  await expect(section.getByRole("status")).toContainText("PDF header found");
  await expect(review).toHaveValue("unchecked");
  const replaced = await checklist();
  expect(replaced).toContain("PDF header found");
  expect(replaced).toContain("Contents require manual review.");
  expect(replaced).not.toContain("I found an issue");
  await review.selectOption("checked");
  expect(await checklist()).toContain("Applicant review: I checked the file against the notice.");
  await section.getByRole("button", { name: /Remove file/ }).click();
  await expect(picker).toBeFocused();
  await rerun.click();
  if (saved) await expect(page.getByText(/Saved revision 3/)).toBeVisible();
  const removed = await checklist();
  expect(removed).toContain("No file selected");
  expect(removed).not.toContain(name);
  expect(removed).not.toContain("Applicant review:");
  await picker.setInputFiles({ name, mimeType: "application/pdf", buffer });
  await page.reload();
  await expect(section.getByRole("status")).toHaveText("No file selected");
  expect(leaks).toEqual([]);
}
