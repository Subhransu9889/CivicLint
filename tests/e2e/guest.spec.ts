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
