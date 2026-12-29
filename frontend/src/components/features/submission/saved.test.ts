import { beforeEach, expect, it } from "vitest";
import { emptyDraft, sampleDraft } from "./model";
import { fittedSize, shrinkPhoto } from "./photo";
import { contactOnly, hasPropertyDetails, readListing, saveListing, savedListingKey } from "./saved";
beforeEach(() => localStorage.clear());
it("restores typed details for seven days, then deletes them", () => {
  saveListing(sampleDraft, 1000);
  expect(readListing(1000 + 7 * 86400000)).toEqual(sampleDraft);
  expect(readListing(1001 + 7 * 86400000)).toBeNull();
  expect(localStorage.getItem(savedListingKey)).toBeNull();
});
it("ignores damaged data and unknown fields", () => {
  localStorage.setItem(savedListingKey, "{broken");
  expect(readListing()).toBeNull();
  saveListing({ ...emptyDraft, title: "Kept", upload_token: "never" });
  expect(readListing()).toEqual({ ...emptyDraft, title: "Kept" });
});
it("carries only contact details to the next listing", () => {
  const next = contactOnly(sampleDraft);
  expect(next.phone).toBe(sampleDraft.phone);
  expect(next.address).toBeUndefined();
  expect(next.bedrooms).toBe("");
  expect(hasPropertyDetails(next)).toBe(false);
  expect(hasPropertyDetails(sampleDraft)).toBe(true);
});
it("keeps proportions, never enlarges, and falls back to the original photo", async () => {
  expect(fittedSize(4096, 3072)).toEqual({ width: 2048, height: 1536 });
  expect(fittedSize(800, 600)).toEqual({ width: 800, height: 600 });
  const file = new File([new Uint8Array(2 * 1024 * 1024)], "a.jpg", { type: "image/jpeg" });
  expect(await shrinkPhoto(file)).toBe(file);
});
