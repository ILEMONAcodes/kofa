import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const json = (data: unknown, status = 200) => ({
  status,
  contentType: "application/json",
  body: JSON.stringify({ data }),
});
// Network-level fixtures only; the live journey is covered by live-landlord-submission.spec.ts.
async function fixtures(page: Page) {
  const seen = { drafts: [] as Record<string, unknown>[], sizes: [] as number[] };
  await page.addInitScript(() => sessionStorage.setItem("kofa-launch-seen", "1"));
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace("/api/v1", "");
    if (path === "/taxonomy")
      return route.fulfill(json({
        listing_types: ["rent", "sale"],
        property_types: ["apartment", "house"],
        furnishing: ["furnished", "semi_furnished", "unfurnished"],
        availability_statuses: ["available", "under_offer", "unavailable"],
        areas: [{ id: "area-1", slug: "wuse-2", neighbourhood: "Wuse 2", city: "Abuja", state: "FCT" }],
        amenities: [{ code: "parking", label: "Parking", category: "parking" }],
      }));
    if (path === "/policies/current")
      return route.fulfill(json({ approved: true, policies: [
        { type: "terms", version: "draft-v1", url: "/resources/terms" },
        { type: "privacy", version: "draft-v1", url: "/resources/privacy" },
      ] }));
    if (path === "/auth/csrf") return route.fulfill(json({ csrf_token: "fixture" }));
    if (path === "/landlord-submissions") {
      seen.drafts.push(request.postDataJSON());
      return route.fulfill(json({ id: "draft-1", status: "draft", upload_token: "secret-upload-token", upload_token_expires_at: "2099-01-01T00:00:00Z" }, 201));
    }
    if (path.endsWith("/files")) {
      seen.sizes.push(request.postDataBuffer()?.length ?? 0);
      return route.fulfill(json({ file_id: `file-${seen.sizes.length}`, kind: "photo", size_bytes: 1, status: "uploaded" }, 201));
    }
    if (path.endsWith("/submit"))
      return route.fulfill(json({ id: "draft-1", status: "submitted", reference: "SUB-2026-000001" }));
    return route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: { code: "UNAUTHENTICATED", message: "Sign in" } }) });
  });
  return seen;
}
async function fillProperty(page: Page) {
  await page.getByLabel("Neighbourhood", { exact: true }).selectOption("Wuse 2");
  await page.getByLabel("Exact address (private)", { exact: true }).fill("12 Fictional Street");
  await page.getByLabel("Price in naira", { exact: true }).fill("3,500,000");
  await page.getByLabel("Bedrooms", { exact: true }).selectOption("3");
  await page.getByLabel("Bathrooms", { exact: true }).selectOption("2");
  await page.getByRole("textbox", { name: "Property description", exact: true }).fill("A bright fictional apartment with parking.");
}
test("three screens submit a listing, survive a refresh and keep contact details for the next one", async ({ page }) => {
  const seen = await fixtures(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/landlord?preview=1&step=receipt");
  await expect(page.getByRole("heading", { name: "Introduce your property.", exact: true })).toBeVisible();
  await expect(page.getByLabel("State", { exact: true })).toHaveCount(0);
  await fillProperty(page);
  await page.reload();
  await expect(page.getByText("Welcome back", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Exact address (private)", { exact: true })).toHaveValue("12 Fictional Street");
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.locator("body").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByText("Add more details (optional)", { exact: true }).click();
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""))).toEqual([]);
  // A problem in the collapsed section must reopen it rather than block silently.
  await page.getByLabel("Payment terms", { exact: true }).selectOption("other");
  await page.getByText("Add more details (optional)", { exact: true }).click();
  await page.getByRole("button", { name: "Continue to photos", exact: true }).click();
  await expect(page.locator(".listing-more")).toHaveAttribute("open", "");
  await page.getByLabel("Payment terms", { exact: true }).selectOption("1 year upfront");
  await page.getByRole("button", { name: "Continue to photos", exact: true }).click();
  // Noise cannot be compressed well, so this is a realistic large camera photo.
  const large = Buffer.from(await page.evaluate(async () => {
    const canvas = Object.assign(document.createElement("canvas"), { width: 3000, height: 2000 });
    const context = canvas.getContext("2d")!;
    const image = context.createImageData(3000, 2000);
    for (let i = 0; i < image.data.length; i++) image.data[i] = i % 4 === 3 ? 255 : Math.random() * 90 + ((i / 12000) % 160);
    context.putImageData(image, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.95).split(",")[1];
  }), "base64");
  expect(large.length).toBeGreaterThan(2 * 1024 * 1024);
  await page.getByLabel("Select property photos", { exact: true }).setInputFiles(
    Array.from({ length: 5 }, (_, i) => ({ name: `room-${i}.jpg`, mimeType: "image/jpeg", buffer: large })),
  );
  await page.getByLabel("Select private ownership evidence", { exact: true }).setInputFiles({ name: "proof.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });
  await page.getByRole("button", { name: "Continue to submit", exact: true }).click();
  await expect(page.getByText("3-bedroom apartment for rent in Wuse 2", { exact: true })).toBeVisible();
  await page.getByLabel("Full name", { exact: true }).fill("Fictional Agent");
  await page.getByLabel("Phone number", { exact: true }).fill("08012345678");
  await page.getByLabel("Relationship to property", { exact: true }).selectOption("authorized_agent");
  for (const box of await page.getByRole("checkbox").all()) await box.check();
  await page.getByRole("button", { name: "Submit for review", exact: true }).click();
  await expect(page.getByText("SUB-2026-000001", { exact: true })).toBeVisible();
  expect(seen.drafts).toHaveLength(1);
  expect(seen.drafts[0]).toMatchObject({ property: { title: "3-bedroom apartment for rent in Wuse 2", payment_terms: "1 year upfront" } });
  expect(seen.sizes).toHaveLength(6);
  for (const size of seen.sizes.slice(0, 5)) expect(size).toBeLessThan(large.length / 2);
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
  expect(stored).not.toContain("secret-upload-token");
  expect(stored).not.toContain("12 Fictional Street");
  await page.getByRole("link", { name: "List another property", exact: true }).click();
  await expect(page.getByLabel("Exact address (private)", { exact: true })).toHaveValue("");
  await page.goto("/landlord?step=review");
  await expect(page.getByLabel("Full name", { exact: true })).toHaveValue("Fictional Agent");
  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("button", { name: "Clear saved details", exact: true }).click();
  await page.goto("/landlord?step=review");
  await expect(page.getByLabel("Full name", { exact: true })).toHaveValue("");
});
test("file limits are visible and direct links cannot bypass required details", async ({ page }) => {
  const seen = await fixtures(page);
  await page.goto("/landlord?step=uploads");
  await page.getByLabel("Select property photos", { exact: true }).setInputFiles({ name: "bad.svg", mimeType: "image/svg+xml", buffer: Buffer.from("<svg/>") });
  await expect(page.getByRole("alert").filter({ hasText: "not supported" })).toBeVisible();
  await page.getByRole("button", { name: "Continue to submit", exact: true }).click();
  await expect(page.locator(".listing-error").filter({ hasText: "at least 5" })).toBeVisible();
  expect(seen.drafts).toHaveLength(0);
});
test("a dropped photo upload retries by itself, then can be resumed or removed", async ({ page }) => {
  const seen = await fixtures(page);
  let failures = 1;
  const keys: string[] = [];
  const removed: string[] = [];
  await page.route("**/landlord-submissions/draft-1/files**", async (route) => {
    const request = route.request();
    if (request.method() === "DELETE") {
      removed.push(new URL(request.url()).pathname.split("/").pop()!);
      return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: { code: "NOT_FOUND", message: "File not found." } }) });
    }
    keys.push(request.headers()["idempotency-key"]);
    if (failures-- > 0) return route.abort("connectionreset");
    return route.fallback();
  });
  await page.goto("/landlord");
  await fillProperty(page);
  await page.getByRole("button", { name: "Continue to photos", exact: true }).click();
  const photos = (count: number) => Array.from({ length: count }, (_, i) => ({ name: `room-${i}.jpg`, mimeType: "image/jpeg", buffer: Buffer.from("small") }));
  await page.getByLabel("Select property photos", { exact: true }).setInputFiles(photos(6));
  await page.getByLabel("Select private ownership evidence", { exact: true }).setInputFiles({ name: "proof.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });
  await page.getByRole("button", { name: "Continue to submit", exact: true }).click();
  await page.getByLabel("Full name", { exact: true }).fill("Fictional Agent");
  await page.getByLabel("Phone number", { exact: true }).fill("08012345678");
  await page.getByLabel("Relationship to property", { exact: true }).selectOption("owner");
  for (const box of await page.getByRole("checkbox").all()) await box.check();
  const submit = page.getByRole("button", { name: "Submit for review", exact: true });
  await submit.click();
  await expect(page.getByText(/Trying file 1 of 7 again/)).toBeVisible();
  failures = 3; // The connection now stays down for the retry and both later attempts.
  await expect(page.getByText(/Press Submit for review to carry on/)).toBeVisible({ timeout: 20000 });
  expect(new Set(keys).size).toBe(1);
  await page.getByRole("button", { name: "Edit photos and evidence", exact: true }).click();
  await page.getByRole("button", { name: "Manage photos, video & evidence", exact: true }).click();
  await page.getByRole("button", { name: "Remove room-0.jpg", exact: true }).click();
  await expect(page.getByRole("button", { name: "Remove room-0.jpg", exact: true })).toHaveCount(0);
  expect(removed).toEqual([keys[0]]);
  await page.getByRole("dialog").getByRole("button", { name: "Close", exact: true }).click();
  failures = 0;
  await page.getByRole("button", { name: "Continue to submit", exact: true }).click();
  await submit.click();
  await expect(page.getByText("SUB-2026-000001", { exact: true })).toBeVisible();
  expect(seen.drafts).toHaveLength(1);
  expect(seen.sizes).toHaveLength(6);
});
