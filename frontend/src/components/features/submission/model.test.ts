import { describe, it, expect } from "vitest";
import { fileProblem, stepProblem, optionalProblem, suggestedTitle, sampleDraft, emptyDraft } from "./model";
describe("listing presentation validation", () => {
  it("accepts complete sample data without changing it", () => {
    for (const step of [
      "property",
      "uploads",
      "review",
    ] as const)
      expect(stepProblem(step, sampleDraft, 5, 1)).toBeNull();
  });
  it("requires contact details but permits optional email", () => {
    expect(stepProblem("review", emptyDraft, 0, 0)).not.toBeNull();
    expect(
      stepProblem("review", { ...sampleDraft, email: "" }, 0, 0),
    ).toBeNull();
    expect(
      stepProblem("review", { ...sampleDraft, phone: "123" }, 0, 0),
    ).not.toBeNull();
  });
  it("validates property description limits", () =>
    expect(
      stepProblem(
        "property",
        { ...sampleDraft, description: "Too short" },
        0,
        0,
      ),
    ).not.toBeNull());
  it.each(["999", "2.123", "garbage", "9007199254740999"])(
    "rejects invalid price %s",
    (price) =>
      expect(
        stepProblem("property", { ...sampleDraft, price }, 0, 0),
      ).not.toBeNull(),
  );
  it("needs no optional field, and flags problems hidden in the collapsed section", () => {
    const essentials = { ...sampleDraft, title: "", hint: "", charge: "", charge_label: "", amenities: "" };
    expect(stepProblem("property", essentials, 0, 0)).toBeNull();
    expect(optionalProblem({ ...essentials, title: "abc" })).not.toBeNull();
    expect(optionalProblem({ ...essentials, charge: "5,000" })).not.toBeNull();
  });
  it("suggests plain titles", () => {
    expect(suggestedTitle(emptyDraft)).toBe("");
    expect(suggestedTitle({ ...sampleDraft, property_type: "studio" })).toBe(
      "Studio for rent in Wuse 2",
    );
  });
  it("requires labels and amounts together", () => {
    expect(
      stepProblem("property", { ...sampleDraft, charge: "" }, 0, 0),
    ).not.toBeNull();
    expect(
      stepProblem("property", { ...sampleDraft, charge_label: "" }, 0, 0),
    ).not.toBeNull();
  });
  it("requires actual bathroom count and Other descriptions", () => {
    expect(
      stepProblem("property", { ...sampleDraft, bathrooms: "21" }, 0, 0),
    ).not.toBeNull();
    expect(
      stepProblem(
        "property",
        { ...sampleDraft, furnishing: "other", furnishingOther: "" },
        0,
        0,
      ),
    ).not.toBeNull();
    expect(
      stepProblem(
        "property",
        { ...sampleDraft, amenities: "Parking,other" },
        0,
        0,
      ),
    ).not.toBeNull();
  });
  it("requires five photos and evidence while video is optional", () => {
    expect(stepProblem("uploads", sampleDraft, 4, 1)).not.toBeNull();
    expect(stepProblem("uploads", sampleDraft, 5, 0)).not.toBeNull();
    expect(stepProblem("uploads", sampleDraft, 5, 1)).toBeNull();
  });
});
describe("local file selection limits", () => {
  it("accepts permitted file metadata", () => {
    expect(
      fileProblem("photo", { type: "image/webp", size: 10 * 1024 * 1024 }, 19),
    ).toBeNull();
    expect(
      fileProblem("document", { type: "application/pdf", size: 2 }, 0),
    ).toBeNull();
    expect(
      fileProblem("video", { type: "video/webm", size: 100 * 1024 * 1024 }, 0),
    ).toBeNull();
  });
  it("rejects unsupported, empty, oversized and excess files", () => {
    expect(
      fileProblem("photo", { type: "image/svg+xml", size: 20 }, 0),
    ).not.toBeNull();
    expect(
      fileProblem("document", { type: "application/pdf", size: 0 }, 0),
    ).not.toBeNull();
    expect(
      fileProblem(
        "video",
        { type: "video/mp4", size: 100 * 1024 * 1024 + 1 },
        0,
      ),
    ).not.toBeNull();
    expect(
      fileProblem("photo", { type: "image/jpeg", size: 1 }, 20),
    ).not.toBeNull();
    expect(
      fileProblem("document", { type: "application/pdf", size: 1 }, 10),
    ).not.toBeNull();
  });
});
