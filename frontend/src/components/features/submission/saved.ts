import { emptyDraft, type Draft } from "./model";
// Typed details only. Upload tokens, selected files and consent are never stored.
export const savedListingKey = "kofa-listing-draft-v1";
export const savedForDays = 7;
const contactKeys = ["full_name", "phone", "email", "relationship"];
const allowedKeys = new Set([
  ...Object.keys(emptyDraft),
  ...contactKeys,
  "title",
  "address",
  "hint",
  "description",
  "conditions",
  "price",
  "charge",
  "payment_termsOther",
  "charge_labelOther",
  "amenitiesOther",
]);
export function contactOnly(draft: Draft): Draft {
  return {
    ...emptyDraft,
    ...Object.fromEntries(contactKeys.map((key) => [key, draft[key] ?? ""])),
  };
}
export function hasPropertyDetails(draft: Draft): boolean {
  return Object.entries(draft).some(
    ([key, value]) =>
      !contactKeys.includes(key) && value !== (emptyDraft[key] ?? ""),
  );
}
export function saveListing(draft: Draft, now = Date.now()) {
  try {
    window.localStorage.setItem(
      savedListingKey,
      JSON.stringify({ savedAt: now, draft }),
    );
  } catch {
    // Private browsing or full storage: the form still works in memory.
  }
}
export function clearListing() {
  try {
    window.localStorage.removeItem(savedListingKey);
  } catch {}
}
export function readListing(now = Date.now()): Draft | null {
  try {
    const raw = window.localStorage.getItem(savedListingKey);
    if (!raw) return null;
    const saved = JSON.parse(raw) as { savedAt?: unknown; draft?: unknown };
    const age = now - Number(saved?.savedAt);
    if (
      !(age >= 0 && age <= savedForDays * 86400000) ||
      typeof saved.draft !== "object" ||
      !saved.draft
    ) {
      clearListing();
      return null;
    }
    return {
      ...emptyDraft,
      ...Object.fromEntries(
        Object.entries(saved.draft).filter(
          ([key, value]) => allowedKeys.has(key) && typeof value === "string",
        ),
      ),
    };
  } catch {
    clearListing();
    return null;
  }
}
