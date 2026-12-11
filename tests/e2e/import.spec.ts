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
  const pages = page.getByRole("article");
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
  await page.getByRole("button", { name: "Review sample proposals" }).click();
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
  await area.getByRole("button", { name: "Find candidate clauses" }).click();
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
  await page.getByRole("button", { name: "Review sample proposals" }).click();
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
  await filter.uncheck();
  await expect(items).toHaveCount(3);

  await picker.setInputFiles("tests/fixtures/pdf/mixed.pdf");
  await area.getByRole("button", { name: "Find candidate clauses" }).click();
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
