import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const screens = [
  "login",
  "register",
  "verify-email",
  "verified",
  "forgot-password",
  "reset-link-sent",
  "reset-password",
  "password-updated",
  "account",
];
test.use({ viewport: { width: 390, height: 844 } });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    sessionStorage.setItem("kofa-launch-seen", "1"),
  );
});
for (const mode of ["Light", "Dark"] as const) {
  test(`all nine auth screens fit the mobile canvas in ${mode} mode`, async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/settings");
    await page.getByRole("radio", { name: mode }).check();
    for (const screen of screens) {
      await page.goto(`/auth-preview/${screen}`);
      await expect(page.locator("html")).toHaveAttribute("data-theme", mode.toLowerCase());
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByRole("radio", { name: mode, exact: true })).toHaveCount(0);
      const sheet = await page.locator(".auth-form").boundingBox();
      expect(sheet?.x).toBeGreaterThan(0);
      expect((sheet?.x ?? 0) + (sheet?.width ?? 0)).toBeLessThan(390);
      for (const input of await page.locator(".auth-form .field-control").all()) {
        expect((await input.boundingBox())?.height).toBeGreaterThanOrEqual(44);
      }
      if (screen === "account") {
        await expect(page.getByRole("navigation", { name: "App navigation" })).toBeVisible();
      }
      const brand = page.getByRole("img", { name: "Kof’a" });
      await expect(brand).toBeVisible();
      expect(await brand.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      if (screen === "login") await page.screenshot({ path: `test-results/login-${mode.toLowerCase()}-390.png` });
    }
  });
}

test("appearance follows the device preference, including across tabs", async ({ page, context }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/settings");
  await expect(page.getByRole("radio", { name: "Light" })).toBeChecked();
  const login = await context.newPage();
  await login.goto("/login");
  await page.getByRole("radio", { name: "Dark" }).check();
  await expect(login.locator("html")).toHaveAttribute("data-theme", "dark");
  await login.reload();
  await expect(login.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(login.getByRole("radio", { name: "Dark" })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
  await page.getByRole("radio", { name: "Light" }).check();
  await expect(login.locator("html")).toHaveAttribute("data-theme", "light");
});

test("password visibility preserves the typed password", async ({ page }) => {
  await page.goto("/login");
  const password = page.getByLabel("Password", { exact: true });
  await password.fill("Example8!");
  await expect(password).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await expect(password).toHaveValue("Example8!");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(password).toHaveAttribute("type", "password");
});

test("registration validates confirmation and only calls the same-origin review endpoint", async ({
  page,
}) => {
  const posts: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST") posts.push(r.url());
  });
  await page.goto("/register");
  await page.getByLabel("Full name",{exact:true}).fill("Example Client");
  await page.getByLabel("Phone number",{exact:true}).fill("+2348012345678");
  await page.getByLabel("I agree to the Terms and Privacy Policy.",{exact:true}).check();
  await page.getByLabel("Email", { exact: true }).fill("mobile-auth-client@example.com");
  await page.getByLabel("Password", { exact: true }).fill("Goodpass8!");
  await page.getByLabel("Confirm password", { exact: true }).fill("Mismatch8!");
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  expect(
    await page
      .getByLabel("Confirm password", { exact: true })
      .evaluate((el: HTMLInputElement) => el.validationMessage),
  ).toBe("Passwords must match.");
  await page.getByLabel("Confirm password", { exact: true }).fill("Goodpass8!");
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(page).toHaveURL(/account\/overview/);
  expect(posts).toEqual(["http://127.0.0.1:3100/api/v1/auth/register"]);
});
test("login and recovery preserve safe return paths and account stays signed out", async ({
  page,
}) => {
  await page.goto("/login?returnTo=%2Fproperties%3Fcity%3DAbuja");
  await page
    .getByRole("link", { name: "Forgot password?", exact: true })
    .click();
  await expect(page).toHaveURL(
    /forgot-password\?returnTo=%2Fproperties%3Fcity%3DAbuja/,
  );
  await page.getByLabel("Email", { exact: true }).fill("mobile-auth-client@example.com");
  await page
    .getByRole("button", { name: "Send reset link", exact: true })
    .click();
  await expect(page).toHaveURL(/reset-link-sent/);
  await page.goto("/account");
  await expect(page).toHaveURL(/login\?returnTo=/);
  await expect(page.getByText("Ada Obi", { exact: true })).toHaveCount(0);
  await page.goto("/login?returnTo=https%3A%2F%2Fevil.example");
  await expect(
    page.getByRole("link", { name: "Continue browsing", exact: true }),
  ).toHaveAttribute("href", "/properties");
});
test("auth content remains reachable at narrow, short and wider viewports", async ({
  page,
}) => {
  test.setTimeout(90000);
  for (const viewport of [
    { width: 360, height: 640 },
    { width: 390, height: 500 },
    { width: 768, height: 1024 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/register");
    await page
      .getByRole("link", { name: "Want to list a property? Start here" })
      .scrollIntoViewIfNeeded();
    await expect(
      page.getByRole("link", { name: "Want to list a property? Start here" }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
});
