import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

async function submitAccount(page: Page, label: string, endpoint: string) {
  for (let i = 0; i < 4; i++) {
    const response = page.waitForResponse((res) =>
      res.url().endsWith(endpoint),
    );
    await page.getByRole("button", { name: label, exact: true }).click();
    const result = await response;
    if (result.status() !== 429) return;
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "Too many attempts",
    );
    const delay = Number(result.headers()["x-retry-after"]);
    expect(delay).toBeGreaterThan(0);
    await new Promise((resolve) => setTimeout(resolve, (delay + 1) * 1000));
  }
  throw new Error("Account submit exceeded its retry budget.");
}

test("email account sessions survive reload and end on sign-out", async ({
  page,
}) => {
  test.setTimeout(120_000);
  test.skip(
    process.env.AUTH_E2E !== "1",
    "Requires a migrated disposable PostgreSQL database.",
  );
  const email = `student-${randomUUID()}@example.test`;
  const password = randomUUID();
  await page.goto("/account");
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.getByRole("link", { name: "Create an account" }).click();
  await page.getByLabel("Display name").fill("Sample Student");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await submitAccount(page, "Create account", "/api/auth/sign-up/email");
  await expect(
    page.getByRole("heading", { name: "Your account" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.goto("/account");
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password + "x");
  await submitAccount(page, "Sign in", "/api/auth/sign-in/email");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Could not sign in",
  );
  await page.getByLabel("Password", { exact: true }).fill(password);
  await submitAccount(page, "Sign in", "/api/auth/sign-in/email");
  await expect(page.getByText(email, { exact: true })).toBeVisible();
});
