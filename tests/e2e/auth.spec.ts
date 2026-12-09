import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("email account sessions survive reload and end on sign-out", async ({
  page,
}) => {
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
  await page.getByRole("button", { name: "Create account" }).click();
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
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Could not sign in",
  );
  await page.getByLabel("Password", { exact: true }).fill(password);
  const attempt = page.waitForResponse((response) =>
    response.url().endsWith("/api/auth/sign-in/email"),
  );
  await page.getByRole("button", { name: "Sign in" }).click();
  const response = await attempt;
  // Desktop and mobile share the same loopback rate-limit bucket.
  if (response.status() === 429) {
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "Too many attempts",
    );
    const delay = Number(response.headers()["x-retry-after"]);
    expect(delay).toBeGreaterThan(0);
    await new Promise((resolve) => setTimeout(resolve, (delay + 1) * 1000));
    await page.getByRole("button", { name: "Sign in" }).click();
  }
  await expect(page.getByText(email, { exact: true })).toBeVisible();
});
