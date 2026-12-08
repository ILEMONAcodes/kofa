import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { reviewLogin } from "./review-helpers";

for (const theme of ["Light", "Dark"] as const) {
  test(`${theme} theme applies to public routes, workspaces, and dialogs`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width: 375, height: 844 });
    await page.goto("/settings");
    await page.getByRole("radio", { name: theme, exact: true }).check();

    async function checkRoute(path: string) {
      const response = await page.goto(path);
      expect(response?.ok(), path).toBe(true);
      await expect(page).toHaveURL(new RegExp(`${path === "/" ? "/" : path}$`));
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme.toLowerCase());
      await expect(page.locator("main")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) })), path).toEqual([]);
    }

    for (const path of ["/settings", "/", "/properties", "/landlord", "/resources/help", "/report"]) {
      await checkRoute(path);
    }
    const missing = await page.goto("/properties/nonexistent-theme-test-listing");
    expect(missing?.status()).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme.toLowerCase());

    await reviewLogin(page, "client");
    await checkRoute("/account/overview");
    await checkRoute("/account/inquiries");

    await reviewLogin(page, "staff");
    await checkRoute("/staff/overview");

    await reviewLogin(page, "admin");
    await checkRoute("/admin/overview");

    await page.goto("/properties");
    await page.getByRole("button", { name: "Open filters" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveCSS("background-color", theme === "Dark" ? "rgb(20, 13, 9)" : "rgb(246, 239, 232)");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });
}
