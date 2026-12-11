import { checkDocumentPreparation } from "./document-preparation";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext } from "@playwright/test";

async function account(
  request: APIRequestContext,
  origin: string,
  existing?: { email: string; password: string; name: string },
) {
  const data = existing ?? {
    email: `review-${randomUUID()}@example.test`,
    password: randomUUID(),
    name: "Synthetic Reviewer",
  };
  for (let attempt = 0; attempt < 4; attempt++) {
    const result = await request.post(
      origin +
        (existing ? "/api/auth/sign-in/email" : "/api/auth/sign-up/email"),
      {
        data,
        headers: { origin },
      },
    );
    if (result.status() !== 429) {
      expect(result.ok()).toBe(true);
      return data;
    }
    const wait = Number(result.headers()["x-retry-after"]);
    expect(wait).toBeGreaterThan(0);
    await new Promise((resolve) => setTimeout(resolve, (wait + 1) * 1000));
  }
  throw new Error("Could not create the test account within its retry budget.");
}

test("save, resume, isolate revisions and delete an owned review", async ({
  page,
  browser,
  baseURL,
}) => {
  test.skip(
    process.env.AUTH_E2E !== "1",
    "Requires disposable migrated PostgreSQL.",
  );
  test.setTimeout(120_000);
  const origin = new URL(baseURL!).origin;
  const credentials = await account(page.request, origin);
  await page.goto("/import");
  await page
    .getByLabel("Choose a public PDF")
    .setInputFiles("public/samples/riverbend.pdf");
  await page.getByRole("button", { name: "Continue to requirements" }).click();
  await page
    .getByRole("button", { name: "Confirm interpretation" })
    .first()
    .click();
  const created = page.waitForRequest(
    (req) => req.method() === "PUT" && req.url().includes("/api/applications/"),
  );
  await page.getByRole("button", { name: "Save review", exact: true }).click();
  const write = await created;
  const endpoint = write.url();
  const { batch } = write.postDataJSON();
  await expect(page.getByText("Review saved.", { exact: true })).toBeVisible();
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await account(page.request, origin, credentials);
  await page.goto("/account");
  await page.getByRole("link", { name: "Saved reviews", exact: true }).click();
  await expect(page.getByText("Preflight has not been run")).toBeVisible();
  await expect(page.getByText(/2027-03-15 17:00:00 UTC\+05:30/)).toBeVisible();
  await page.getByRole("link", { name: "riverbend.pdf", exact: true }).click();
  await expect(page).toHaveURL(/\/applications\/[a-f0-9-]+$/);
  const savedURL = page.url();
  await page.reload();
  await expect(page.getByText(/3 proposals · 1 confirmed/)).toBeVisible();
  await expect(page.getByText("Review history (1)")).toBeVisible();
  const exportUrl = (revision: number) =>
    endpoint + "/exports?kind=report&revision=" + revision;
  async function readDownload(label: string, filename: string) {
    const pending = page.waitForEvent("download");
    await page.getByRole("button", { name: label, exact: true }).click();
    const file = await pending;
    expect(file.suggestedFilename()).toBe(filename);
    const stream = await file.createReadStream();
    if (!stream) throw new Error("Download did not produce a file.");
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk);
    return Buffer.concat(chunks).toString("utf8");
  }
  expect((await page.request.get(exportUrl(1))).status()).toBe(409);
  const other = await browser.newContext();
  try {
    expect(
      (
        await other.request.put(endpoint, {
          headers: { origin },
          data: { revision: 1, batch },
        })
      ).status(),
    ).toBe(401);
    const mutation = { headers: { origin }, data: { revision: 1, facts: {} } };
    expect((await other.request.patch(endpoint, mutation)).status()).toBe(401);
    expect((await other.request.get(exportUrl(1))).status()).toBe(401);
    const second = await account(other.request, origin);
    expect((await other.request.patch(endpoint, mutation)).status()).toBe(404);
    expect((await other.request.get(exportUrl(1))).status()).toBe(404);
    const foreign = await other.newPage();
    await foreign.goto(origin + "/dashboard");
    await expect(
      foreign.getByRole("link", { name: "riverbend.pdf" }),
    ).toHaveCount(0);
    await foreign.goto(savedURL);
    await expect(
      foreign.getByRole("heading", { name: "riverbend.pdf" }),
    ).toHaveCount(0);
    await expect(foreign.getByText("404", { exact: true })).toBeVisible();
    await foreign.goto(savedURL + "/preflight");
    await expect(foreign.getByText("404", { exact: true })).toBeVisible();
    expect(
      (
        await other.request.put(endpoint, {
          headers: { origin },
          data: { revision: 1, batch },
        })
      ).status(),
    ).toBe(404);
    expect(
      (
        await other.request.delete(endpoint, {
          headers: { origin },
          data: { revision: 1 },
        })
      ).status(),
    ).toBe(404);
    const db = new Pool({ connectionString: process.env.DATABASE_URL });
    try {
      const expired = await db.query(
        `UPDATE "session" SET expires_at = (now() AT TIME ZONE 'UTC') - interval '1 minute' WHERE user_id IN (SELECT id FROM "user" WHERE email=$1)`,
        [second.email],
      );
      expect(expired.rowCount).toBe(1);
      expect((await other.request.get(exportUrl(1))).status()).toBe(401);
    } finally {
      await db.end();
    }
    expect(
      (
        await other.request.delete(endpoint, {
          headers: { origin },
          data: { revision: 1 },
        })
      ).status(),
    ).toBe(401);
  } finally {
    await other.close();
  }
  await page
    .getByRole("link", { name: "Applicant facts and preflight" })
    .click();
  await expect(page.getByText("No preflight run saved yet.")).toBeVisible();
  await page
    .getByLabel("Submission time with timezone")
    .fill("2027-03-15T16:59:00+05:30");
  await page
    .getByRole("button", { name: "Save facts and run preflight" })
    .click();
  await expect(
    page.getByRole("heading", { name: /REQ-001 · PASS/ }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Submission time with timezone")).toHaveValue(
    "2027-03-15T16:59:00+05:30",
  );
  const report = await readDownload(
    "Download readiness report",
    "civiclint-r2-report.txt",
  );
  expect(report.indexOf("REQ-002 · UNKNOWN")).toBeGreaterThan(0);
  expect(report.indexOf("REQ-001 · PASS")).toBeGreaterThan(
    report.indexOf("REQ-002 · UNKNOWN"),
  );
  expect(report).toContain("Page 1: “Applications must be submitted before");
  const checklist = await readDownload(
    "Download document checklist",
    "civiclint-r2-checklist.txt",
  );
  expect(checklist).toContain("Awaiting requirement review");
  expect(checklist).toContain("Deadline · Confirmed interpretation · application\nREQ-001 · Page 1:");
  expect(checklist).toContain("before 17:00 India Standard Time on 15 March 2027.");
  expect(checklist).toContain("Page 2:");
  await page
    .getByLabel("Editable email draft")
    .fill("Please confirm the application channel.");
  expect(
    await readDownload("Download email draft", "civiclint-r2-email-draft.txt"),
  ).toBe("Please confirm the application channel.");
  await page.getByLabel("Submission time with timezone").fill("");
  await expect(
    page.getByRole("button", { name: "Download readiness report" }),
  ).toBeDisabled();
  await expect(page.getByText(/Previous results are stale/)).toBeVisible();
  expect(
    (
      await page.request.patch(endpoint, {
        headers: { origin },
        data: { revision: 1, facts: {} },
      })
    ).status(),
  ).toBe(409);
  await page.getByRole("link", { name: "Back to saved review" }).click();
  await page
    .getByRole("button", { name: "Confirm interpretation" })
    .first()
    .click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Review saved.", { exact: true })).toBeVisible();
  expect(
    (
      await page.request.put(endpoint, {
        headers: { origin },
        data: { revision: 1, batch },
      })
    ).status(),
  ).toBe(409);
  expect(
    (
      await page.request.delete(endpoint, {
        headers: { origin },
        data: { revision: 1 },
      })
    ).status(),
  ).toBe(409);
  await page.reload();
  await expect(page.getByText(/3 proposals · 2 confirmed/)).toBeVisible();
  await page.goto("/dashboard");
  await expect(
    page.getByText("Previous results are stale. Rerun preflight."),
  ).toBeVisible();
  await page.getByRole("link", { name: "riverbend.pdf", exact: true }).click();
  for (const rev of [2, 3])
    expect((await page.request.get(exportUrl(rev))).status()).toBe(409);
  await page
    .getByRole("link", { name: "Applicant facts and preflight" })
    .click();
  await expect(page.getByText(/Previous results are stale/)).toBeVisible();
  await page.getByLabel("Academic route").selectOption("undergraduate");
  await page.getByLabel("Aggregate percentage").fill("69");
  await page
    .getByRole("button", { name: "Save facts and run preflight" })
    .click();
  await expect(
    page.getByRole("heading", { name: /REQ-002 · FAIL/ }),
  ).toBeVisible();
  expect(
    await readDownload("Download readiness report", "civiclint-r4-report.txt"),
  ).toContain("REQ-002 · FAIL");
  expect((await page.request.get(exportUrl(2))).status()).toBe(409);
  await page.goto("/dashboard");
  await expect(
    page.getByText("Mandatory checks · 1 failed · 1 unresolved"),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Open preflight for riverbend.pdf" })
    .click();
  const fix = page.getByRole("link", { name: "Review aggregate percentage" });
  await fix.focus();
  await page.keyboard.press("Enter");
  const score = page.getByLabel("Aggregate percentage");
  await expect(score).toBeFocused();
  await score.fill("70");
  await expect(fix).toHaveCount(0);
  await page.getByRole("button", { name: "Save facts and run preflight" }).click();
  await expect(page.getByRole("heading", { name: /REQ-002 · PASS/ })).toBeVisible();
  const reviewLink = page.getByRole("link", { name: "Review requirement REQ-003" });
  await reviewLink.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: /REQ-003 · document/ })).toBeFocused();
  await page.getByRole("button", { name: "Delete review" }).click();
  await page.getByRole("button", { name: "Confirm deletion" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("link", { name: "riverbend.pdf" })).toHaveCount(
    0,
  );
});

test("save a source-confirmed submission instruction and use it in preflight", async ({
  page,
  browser,
  baseURL,
}) => {
  test.skip(
    process.env.AUTH_E2E !== "1",
    "Requires disposable migrated PostgreSQL.",
  );
  test.setTimeout(120_000);
  await account(page.request, new URL(baseURL!).origin);
  const quote =
    "Submit the application through the fictional Northbank portal.";
  const fixture = await browser.newPage();
  await fixture.setContent(`<p>${quote}</p>`);
  const pdf = await fixture.pdf();
  await fixture.close();
  await page.goto("/import");
  await page
    .getByLabel("Choose a public PDF")
    .setInputFiles({
      name: "northbank.pdf",
      mimeType: "application/pdf",
      buffer: pdf,
    });
  await page.getByRole("button", { name: "Continue to requirements" }).click();
  const reviewedQuote = await page.getByRole("region", { name: "Requirement review" }).locator("blockquote").innerText();
  expect(reviewedQuote).toContain("Submit the application");
  expect(reviewedQuote).toContain("Northbank portal.");
  await page
    .getByRole("button", { name: "Confirm submission wording" })
    .click();
  await expect(
    page.getByText("Source wording confirmed", { exact: false }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Save review", exact: true }).click();
  await page.getByRole("link", { name: "Open saved review" }).click();
  await page
    .getByRole("link", { name: "Applicant facts and preflight" })
    .click();
  await page
    .getByRole("button", { name: "Save facts and run preflight" })
    .click();
  await expect(
    page.getByRole("heading", { name: /REQ-001 · UNKNOWN/ }),
  ).toBeVisible();
  const exports = page.getByRole("region", {
    name: "Download your application files",
  });
  await expect(exports).toContainText(`Page 1: “${reviewedQuote}”`);
  await expect(exports.getByLabel("Editable email draft")).toHaveValue(
    /^To: \n/,
  );
});

test("prepare a confirmed saved document locally across reruns", async ({ page, baseURL }) => {
  test.skip(process.env.AUTH_E2E !== "1", "Requires disposable migrated PostgreSQL.");
  test.setTimeout(120_000);
  await account(page.request, new URL(baseURL!).origin);
  await page.goto("/import");
  await page.getByLabel("Choose a public PDF").setInputFiles("public/samples/riverbend.pdf");
  await page.getByRole("button", { name: "Continue to requirements" }).click();
  await page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: /· document$/ }) }).getByRole("button", { name: "Confirm interpretation" }).click();
  await page.getByRole("button", { name: "Save review", exact: true }).click();
  await page.getByRole("link", { name: "Continue to applicant facts and preflight" }).click();
  await checkDocumentPreparation(page, true);
});

test("prepare a custom document from confirmed source wording", async ({ page, browser, baseURL }) => {
  test.skip(process.env.AUTH_E2E !== "1", "Requires disposable migrated PostgreSQL.");
  test.setTimeout(120_000);
  await account(page.request, new URL(baseURL!).origin);
  const fixture = await browser.newPage();
  const quote = "Attach a certificate to the application.";
  await fixture.setContent(`<p>${quote}</p>`);
  const pdf = await fixture.pdf();
  await fixture.close();
  await page.goto("/import");
  await page.getByLabel("Choose a public PDF").setInputFiles({
    name: "synthetic-certificate-notice.pdf", mimeType: "application/pdf", buffer: pdf,
  });
  await page.getByRole("button", { name: "Continue to requirements" }).click();
  await page.getByRole("checkbox", { name: /Documents only/ }).check();
  await page.getByRole("button", { name: "Confirm document wording" }).click();
  await page.getByRole("button", { name: "Save review", exact: true }).click();
  await page.getByRole("link", { name: "Open saved review" }).click();
  await expect(page.getByText("1 with confirmed source wording", { exact: false })).toBeVisible();
  await page.getByRole("link", { name: "Applicant facts and preflight" }).click();
  const documents = page.getByRole("region", { name: "Prepare your documents" });
  await expect(documents).toContainText(quote);
  await documents.getByLabel("Choose a file for REQ-001").setInputFiles({
    name: "fictional-certificate.txt", mimeType: "text/plain", buffer: Buffer.from("fictional"),
  });
  await documents.getByLabel("Your manual review for REQ-001").selectOption("checked");
  await page.getByRole("button", { name: "Save facts and run preflight" }).click();
  const result = page.getByRole("article").filter({ hasText: "REQ-001 · UNKNOWN" });
  await expect(result).toContainText("Check the document manually");
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download document checklist" }).click();
  const stream = await (await pending).createReadStream();
  if (!stream) throw new Error("Missing checklist stream");
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk);
  const list = Buffer.concat(chunks).toString();
  expect(list).toContain(`At application\nREQ-001 · Page 1: “${quote}”`);
  expect(list).toContain("Application-stage check: UNKNOWN");
  expect(list).toContain("Applicant review: I checked the file against the notice.");
  expect(list).toContain("Selected file: fictional-certificate.txt. Check the format manually.");
});
