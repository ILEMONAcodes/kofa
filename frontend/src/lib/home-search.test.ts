import { describe, it, expect } from "vitest";
import { homeSearchHref } from "./home-search";
describe("homepage search handoff", () => {
  it("serializes rent and integer kobo budget", () => {
    const url = new URL(
      homeSearchHref({
        city: "Abuja",
        other: "",
        listingType: "rent",
        budget: 500000000,
      }),
      "http://localhost",
    );
    expect(url.searchParams.get("city")).toBe("Abuja");
    expect(url.searchParams.get("price_max")).toBe("500000000");
    expect(url.searchParams.get("listing_type")).toBe("rent");
  });
  it("uses the contract sale enum for Buy", () =>
    expect(
      homeSearchHref({
        city: "Abuja",
        other: "",
        listingType: "sale",
        budget: null,
      }),
    ).toBe("/properties?listing_type=sale&city=Abuja"));
  it("encodes Other as supported text search rather than a taxonomy enum", () => {
    const url = new URL(
      homeSearchHref({
        city: "other",
        other: "  Ground floor & garden ",
        listingType: "rent",
        budget: 0,
      }),
      "http://localhost",
    );
    expect(url.searchParams.get("q")).toBe("Ground floor & garden");
    expect(url.searchParams.has("city")).toBe(false);
    expect(url.searchParams.get("price_max")).toBe("0");
  });
});

it("includes the selected neighbourhood and the minimum price in kobo", () => {
  const href = homeSearchHref({
    city: "Abuja",
    area: "abuja-jabi",
    other: "",
    listingType: "sale",
    minimumBudget: 250000050,
    budget: 500000000,
  });
  expect(href).toBe("/properties?listing_type=sale&city=Abuja&area=abuja-jabi&price_min=250000050&price_max=500000000");
});
