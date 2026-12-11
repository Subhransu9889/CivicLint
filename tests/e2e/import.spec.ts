import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { expect, test } from "@playwright/test";

const sample = "public/samples/riverbend.pdf";

test("inspect a local notice, its page order and fingerprint", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Import a notice" }).click();
  const input = page.getByLabel("Choose a public PDF");
  await input.setInputFiles(sample);
  await expect(page.getByRole("status")).toHaveText(
    "Text found on 2 of 2 pages.",
  );
  const next = page.getByRole("button", { name: "Continue to requirements" });
  await expect(next).toBeVisible();
  const pages = page.getByRole("article");
  expect(await next.evaluate((button) =>
    Boolean(button.compareDocumentPosition(document.querySelector("article")!) & Node.DOCUMENT_POSITION_FOLLOWING),
  )).toBe(true);
  await expect(pages.nth(0)).toContainText("at least 70 percent");
  await expect(pages.nth(1)).toContainText("original transcript");
  await page.getByText("Source fingerprint").click();
  await expect(page.locator("code")).toContainText(
    createHash("sha256").update(readFileSync(sample)).digest("hex"),
  );
  await page.reload();
  await expect(pages).toHaveCount(0);
});

test("flag mixed and image-only notices, reject invalid files and recover", async ({
  page,
}) => {
  await page.goto("/import");
  const input = page.getByLabel("Choose a public PDF");
  for (const [name, coverage] of [
    ["mixed", "1 of 2"],
    ["image-only", "0 of 1"],
  ]) {
    await input.setInputFiles(`tests/fixtures/pdf/${name}.pdf`);
    await expect(page.getByRole("status")).toContainText(coverage);
    await expect(page.getByText("Incomplete source coverage.")).toBeVisible();
    if (name === "image-only") {
      await expect(page.getByRole("button", { name: "Continue to requirements" })).toHaveCount(0);
      const chooser = page.waitForEvent("filechooser");
      await page.getByRole("button", { name: "Choose another PDF" }).click();
      await chooser;
    } else {
      await expect(page.getByRole("button", { name: "Continue to requirements" })).toBeEnabled();
    }
    await expect(page.getByRole("article").last()).toContainText(
      "No readable text",
    );
  }
  for (const [buffer, message] of [
    [Buffer.from("fake"), "PDF signature"],
    [Buffer.from("%PDF-1.4\ninvalid"), "could not be read"],
    [Buffer.alloc(8 * 1024 * 1024 + 1), "8 MiB"],
  ] as const) {
    await input.setInputFiles({
      name: "notice.pdf",
      mimeType: "application/pdf",
      buffer,
    });
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      message,
    );
    await expect(page.getByRole("article")).toHaveCount(0);
  }
  await input.setInputFiles(sample);
  await expect(page.getByRole("status")).toContainText("2 of 2");
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
});

test("stop a stalled worker and retry the same notice", async ({ page }) => {
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    let stallFirst = true;
    window.Worker = class extends NativeWorker {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        if (stallFirst) {
          stallFirst = false;
          this.terminate();
          document.documentElement.dataset.workerStalled = "true";
        }
      }
    };
  });
  await page.clock.install();
  await page.goto("/import");
  const input = page.getByLabel("Choose a public PDF");
  await input.setInputFiles(sample);
  await expect(page.getByRole("status")).toContainText("Opening");
  await expect(page.locator("html")).toHaveAttribute(
    "data-worker-stalled",
    "true",
  );
  await page.clock.fastForward(30_001);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "timed out",
  );
  await input.setInputFiles(sample);
  await expect(page.getByRole("status")).toContainText("2 of 2");
});

test("review, correct and recheck a cited proposal after PDF import", async ({
  page,
}) => {
  await page.goto("/import");
  await page.getByLabel("Choose a public PDF").setInputFiles(sample);
  await page.getByRole("button", { name: "Continue to requirements" }).click();
  const area = page.getByRole("region", { name: "Requirement review" });
  const rule = area
    .getByRole("listitem")
    .filter({ hasText: "original transcript" });
  await expect(rule).toContainText("Quote matched");
  await rule.getByRole("button", { name: "Confirm interpretation" }).click();
  await expect(rule).toContainText("Confirmed by you");
  await rule.getByRole("button", { name: "Edit requirement" }).click();
  await rule.getByLabel("Source page number").fill("1");
  await rule.getByRole("button", { name: "Save correction" }).click();
  await expect(rule).toContainText("Quote mismatch");
  await expect(
    rule.getByRole("button", { name: "Confirm interpretation" }),
  ).toHaveCount(0);
  await expect(rule).toContainText("Review history (2)");
  await page
    .getByLabel("Choose a public PDF")
    .setInputFiles("tests/fixtures/pdf/mixed.pdf");
  await area.getByRole("button", { name: "Continue to requirements" }).click();
  await expect(area).toContainText("incomplete on pages 2");
  await expect(area).not.toContainText("Review history");
  await area.getByRole("button", { name: "Add a missing clause" }).click();
  await area
    .getByLabel("Source quotation")
    .fill("Fictional application requirements");
  await area.getByRole("button", { name: "Add clause for review" }).click();
  await expect(area.getByRole("listitem").last()).toContainText(
    "Quote matched",
  );
});

test("find and review document clauses before signing in", async ({ page }) => {
  await page.goto("/import");
  const picker = page.getByLabel("Choose a public PDF");
  await picker.setInputFiles(sample);
  await page.getByRole("button", { name: "Continue to requirements" }).click();
  const area = page.getByRole("region", { name: "Requirement review" });
  const filter = area.getByRole("checkbox", { name: /Documents only/ });
  await filter.focus();
  await page.keyboard.press("Space");
  const items = area.getByRole("listitem");
  await expect(items).toHaveCount(1);
  await expect(items).toContainText("Provide a PDF copy of the transcript at joining");
  await expect(items).toContainText("Proposed timing and priority: joining");
  await expect(items.getByRole("link", { name: "Source page 2" })).toHaveAttribute("href", "#source-page-2");
  await items.getByRole("button", { name: "Confirm interpretation" }).click();
  await expect(items).toContainText("Confirmed by you");
  await expect(items).not.toContainText("Proposed timing");
  await area.getByText("Prepare documents in this tab", { exact: true }).click();
  const prep = area.getByRole("region", { name: "Prepare your documents" });
  await prep.getByLabel(/Choose a file/).setInputFiles({
    name: "synthetic-import-copy.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-local-fixture"),
  });
  await expect(prep.getByRole("status")).toContainText("PDF header found");
  await prep.getByLabel(/Your manual review/).selectOption("issue");
  await prep.getByRole("link", { name: "Source page 2" }).click();
  await expect(page.locator("#source-page-2")).toBeFocused();
  const pending = page.waitForEvent("download");
  await area.getByRole("button", { name: "Download notice checklist" }).click();
  const file = await pending;
  const hash = createHash("sha256").update(readFileSync(sample)).digest("hex");
  expect(file.suggestedFilename()).toBe(`civiclint-notice-${hash.slice(0, 12)}-checklist.txt`);
  const stream = await file.createReadStream();
  if (!stream) throw new Error("Missing notice checklist");
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk);
  const contents = Buffer.concat(chunks).toString();
  expect(contents).toContain("Notice SHA-256: " + hash);
  expect(contents).toContain("At joining\nREQ-003 · Page 2:");
  expect(contents).toContain("Provide a PDF copy of the transcript at joining.");
  expect(contents).toContain("Deadline · Needs review\nREQ-001 · Page 1:");
  expect(contents).toContain("before 17:00 India Standard Time on 15 March 2027.");
  expect(contents).not.toContain("Application-stage check:");
  expect(contents).toContain("Selected file: synthetic-import-copy.pdf. PDF header found");
  expect(contents).toContain("Applicant review: I found an issue.");
  await items.getByRole("button", { name: "Edit requirement" }).click();
  await items.getByRole("button", { name: "Save correction" }).click();
  await expect(area.getByText("Prepare documents in this tab", { exact: true })).toHaveCount(0);
  await items.getByRole("button", { name: "Confirm interpretation" }).click();
  await area.getByText("Prepare documents in this tab", { exact: true }).click();
  await expect(prep.getByRole("status")).toHaveText("No file selected");
  await filter.uncheck();
  await expect(items).toHaveCount(3);

  await picker.setInputFiles("tests/fixtures/pdf/mixed.pdf");
  await area.getByRole("button", { name: "Continue to requirements" }).click();
  await filter.check();
  await expect(area).toContainText("No clauses are currently classified as documents");
  await expect(area).toContainText("incomplete on pages 2");
  await area.getByRole("button", { name: "Add a missing document clause" }).click();
  await area.getByLabel("Source quotation").fill("Fictional application requirements");
  await area.getByRole("button", { name: "Add clause for review" }).click();
  await expect(items).toHaveCount(1);
  await expect(items).toContainText("Needs review");
  await expect(items).toContainText("Quote matched");
  await expect(filter).toHaveAccessibleName("Documents only (1)");
});
