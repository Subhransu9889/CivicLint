import { checkDocumentPreparation } from "./document-preparation";
import { test, expect } from "@playwright/test";
test("inspect a failed check, correct facts and rerun into the report", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Try guest preflight" }).click();
  const checks = page.getByRole("region", { name: "Application checks" });
  const academic = checks
    .getByRole("article")
    .filter({ hasText: "Academic threshold" });
  await expect(academic).toContainText("Failed");
  await expect(checks).toContainText("Unknown");
  await expect(checks).toContainText("Not applicable");
  const evidence = academic.getByRole("button", { name: /Source/ });
  await evidence.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog").locator("mark")).toHaveText(
    /at least 70 percent/,
  );
  await page.keyboard.press("Escape");
  await expect(evidence).toBeFocused();
  await academic.getByRole("link", { name: "Edit sample facts" }).click();
  await expect(page.getByLabel("Academic route")).toBeFocused();
  await page.getByLabel("Aggregate percentage").fill("70");
  await expect(
    page.getByRole("status").filter({ hasText: "stale" }),
  ).toBeVisible();
  await expect(
    page.getByText("Rerun preflight to preview a current report."),
  ).toBeVisible();
  await page.getByLabel("Fictional submission time").fill("2027-03-15T16:59");
  await page
    .getByLabel("Original transcript", { exact: true })
    .selectOption("absent");
  await page.getByRole("button", { name: "Rerun preflight" }).click();
  await expect(academic).toContainText("Passed");
  await page.getByText("View report for run 2").click();
  const report = page.locator("details");
  await expect(report).toContainText("All applicable sample checks passed");
  await expect(report).toContainText("reported absent");
  await expect(report).toContainText(
    "The issuing authority makes final decisions",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByLabel("Academic route").selectOption("graduate");
  await expect(page.getByLabel("Aggregate percentage")).toHaveCount(0);
  await page.getByRole("button", { name: "Rerun preflight" }).click();
  await expect(academic).toContainText("Not applicable");
  await page.reload();
  await expect(academic).toContainText("Failed");
  await expect(
    page.getByLabel("Original transcript", { exact: true }),
  ).toHaveValue("");
});

test("download current results and retain email edits across reruns", async ({ page }) => {
  await page.goto("/sample/preflight");
  async function contents(button: string, filename: string) {
    const pending = page.waitForEvent("download");
    await page.getByRole("button", { name: button, exact: true }).click();
    const download = await pending;
    expect(download.suggestedFilename()).toBe(filename);
    const stream = await download.createReadStream();
    if (!stream) throw new Error("Download stream unavailable");
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk);
    return Buffer.concat(chunks).toString("utf8");
  }
  const report = await contents("Download report", "riverbend-sample-run-1-report.txt");
  expect(report).toContain("Mandatory application checks needing attention: 2");
  expect(report).toContain("Academic threshold · Failed");
  expect(report).toContain("Submission deadline · Unknown");
  expect(report).toContain("Page 1: “Applications must be submitted before 17:00");
  const draft = page.getByLabel("Editable email draft");
  await expect(draft).toHaveValue(/^To: \n/);
  await draft.fill("Please confirm where I should apply.");
  await page.getByLabel("Original transcript", { exact: true }).selectOption("present");
  for (const name of ["Download report", "Download checklist", "Download email draft"]) {
    await expect(page.getByRole("button", { name, exact: true })).toBeDisabled();
  }
  await page.getByRole("button", { name: "Rerun preflight" }).click();
  const checklist = await contents("Download checklist", "riverbend-sample-run-2-checklist.txt");
  expect(checklist).toContain("mandatory at joining");
  expect(checklist).toContain("Self-reported presence: reported present.");
  expect(checklist).toContain("DOC-001 · Page 2");
  expect(await contents("Download email draft", "riverbend-sample-run-2-email-draft.txt")).toBe("Please confirm where I should apply.");
});

test("prepare a guest document locally across reruns", async ({ page }) => {
  await page.goto("/sample/preflight");
  await checkDocumentPreparation(page, false);
});
