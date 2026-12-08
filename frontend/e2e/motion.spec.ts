import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 620 } });

test("homepage entrances are directional and sections animate once as they enter view", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const heading = page.getByRole("heading", { level: 1 });
  const artwork = page.locator(".editorial-hero-image img");
  const form = page.getByRole("form", { name: "Search properties" });
  for (const [element, direction] of [[heading, "left"], [artwork, "right"], [form, "center"]] as const) {
    await expect(element).toHaveAttribute("data-entrance", direction);
    await expect(element).toHaveCSS("animation-name", "content-entrance");
  }

  const footer = page.locator(".editorial-footer-inner");
  await expect(footer).not.toHaveAttribute("data-entered", "");
  await footer.evaluate((element) => {
    element.addEventListener("animationstart", () => {
      element.setAttribute("data-test-entrances", String(Number(element.getAttribute("data-test-entrances")) + 1));
    });
  });
  await footer.scrollIntoViewIfNeeded();
  await expect(footer).toHaveAttribute("data-test-entrances", "1");
  await page.evaluate(() => window.scrollTo(0, 0));
  await footer.scrollIntoViewIfNeeded();
  await expect(footer).toHaveAttribute("data-test-entrances", "1");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1280);
});

test("reduced motion keeps the hero, cards, and forms visible without entrances", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const card = page.getByRole("link", { name: "Explore Jabi", exact: true });
  await card.scrollIntoViewIfNeeded();
  await expect(card).toBeVisible();
  await expect(card.locator("..")).toHaveCSS("animation-name", "none");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("animation-name", "none");

  await page.goto("/login");
  const form = page.locator(".auth-form");
  await expect(form).toBeVisible();
  await expect(form).toHaveCSS("animation-name", "none");
  await page.getByLabel("Email", { exact: true }).focus();
  await expect(page.getByLabel("Email", { exact: true })).toBeFocused();
});
