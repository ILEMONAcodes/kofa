import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.use({ viewport: { width: 1280, height: 900 } });

for (const theme of ["Light", "Dark"] as const) {
  test(`desktop homepage matches the editorial layout in ${theme.toLowerCase()} mode`, async ({ page }) => {
    await page.goto("/settings");
    await page.getByRole("radio", { name: theme, exact: true }).check();
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme.toLowerCase());
    const heading = page.getByRole("heading", { name: "A place to call your own.", exact: true, level: 1 });
    await expect(heading).toBeVisible();
    const hero = page.locator(".editorial-hero-image img");
    await expect.poll(() => hero.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0 && img.currentSrc.endsWith("/desktop-home-hero.webp"))).toBe(true);
    await expect(page.getByRole("form", { name: "Search properties" })).toBeInViewport();
    await expect(page.getByRole("region", { name: "Abuja neighbourhoods" }).getByRole("link", { name: "Explore Jabi", exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "From search to viewing" }).getByRole("listitem")).toHaveCount(3);
    await expect(page.getByRole("radio", { name: theme })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }))).toEqual([]);
    const areaImages = page.getByRole("region", { name: "Abuja neighbourhoods" }).locator("img");
    await expect.poll(() => areaImages.evaluateAll((images) => images.every((image) => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
    const backdrop = await page.locator(".editorial-hero").evaluate((element) => getComputedStyle(element, "::before").backgroundImage);
    expect(backdrop).toContain("/assets/auth-architecture.webp");
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `test-results/desktop-home-${theme.toLowerCase()}.png` });

    await page.setViewportSize({ width: 900, height: 850 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto("/properties");
    await expect(page.getByRole("heading", { name: "Explore properties in Abuja" })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Furnishing" })).toBeHidden();
    await page.getByRole("button", { name: "More filters" }).click();
    await expect(page.getByRole("combobox", { name: "Furnishing" })).toBeVisible();
    await page.getByRole("button", { name: "Fewer filters" }).click();
    await expect(page.getByRole("combobox", { name: "Furnishing" })).toBeHidden();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme.toLowerCase());
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test("desktop search validates price bounds and hands off the selected neighbourhood", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("form", { name: "Search properties" });
  await search.getByRole("button", { name: "Buy", exact: true }).click();
  await expect(search.getByRole("button", { name: "Buy" })).toHaveAttribute("aria-pressed", "true");
  await search.getByLabel("Location", { exact: true }).selectOption({ label: "Jabi" });
  await search.getByLabel("Min price").fill("2,000,000");
  await search.getByLabel("Max price").fill("1,000,000");
  await search.getByRole("button", { name: "Search properties" }).click();
  await expect(search.getByLabel("Max price")).toHaveAttribute("aria-invalid", "true");
  await search.getByLabel("Max price").fill("5,000,000.25");
  await search.getByRole("button", { name: "Search properties" }).click();
  await expect(page).toHaveURL(/\/properties\?/);
  const params = new URL(page.url()).searchParams;
  expect(params.get("listing_type")).toBe("sale");
  expect(params.get("city")).toBe("Abuja");
  expect(params.get("area")).toBe("abuja-jabi");
  expect(params.get("price_min")).toBe("200000000");
  expect(params.get("price_max")).toBe("500000025");
});

test("desktop search sends a custom location as a text preference", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("form", { name: "Search properties" });
  await search.getByLabel("Location", { exact: true }).selectOption({ label: "Other location" });
  await search.getByLabel("Specify your location").fill("Quiet courtyard");
  await search.getByRole("button", { name: "Search properties" }).click();
  await expect(page).toHaveURL(/\/properties\?/);
  const params = new URL(page.url()).searchParams;
  expect(params.get("q")).toBe("Quiet courtyard");
  expect(params.get("city")).toBeNull();
  await expect(page.getByLabel("Text-search preference")).toHaveValue("Quiet courtyard");
});
