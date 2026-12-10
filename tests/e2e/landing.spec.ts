import { expect, test } from "@playwright/test";

for (const preference of ["no-preference", "reduce"] as const) {
  test(`feature navigation with ${preference} motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: preference });
    // Record actual Web Animations calls even when CI renders slower than the transition.
    await page.addInitScript(() => {
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (...args) {
        if (this.parentElement?.id === "feature-preview")
          this.setAttribute("data-motion-started", "true");
        return animate.apply(this, args);
      };
    });
    await page.goto("/");
    const picker = page.getByRole("group", {
      name: "Choose a feature to explore",
    });
    await picker.getByRole("radio", { name: "Source evidence" }).focus();
    await page.keyboard.press("ArrowDown");
    await expect(
      picker.getByRole("radio", { name: "Eligibility checks" }),
    ).toBeChecked();
    const preview = page.locator("#feature-preview");
    await expect(preview.getByRole("heading")).toHaveText(
      "See what changes the result.",
    );
    await expect(preview.locator("[data-motion-started]")).toHaveCount(
      preference === "reduce" ? 0 : 1,
    );
    await picker.getByText("Document checklist").click();
    await preview
      .getByRole("link", { name: "Read the joining requirements" })
      .click();
    await expect(page).toHaveURL(/\/sample#page-2$/);
    await page
      .getByRole("navigation", { name: "Footer navigation" })
      .getByRole("link", { name: "Field guide" })
      .click();
    await expect(page).toHaveURL(/\/#guide$/);
    await expect(page.getByRole("contentinfo")).toContainText("Guest privacy");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}

test("public notice guidance opens from the keyboard", async ({ page }) => {
  await page.goto("/");
  const question = page.getByText("Which files can I use?", { exact: true });
  await question.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText(/Choose a public notice in PDF format/)).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByText(/Choose a public notice in PDF format/)).toBeHidden();
});
