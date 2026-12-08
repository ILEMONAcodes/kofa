import type { ListingType } from "@/types/property";
export function homeSearchHref({
  city,
  other,
  listingType,
  budget,
  minimumBudget = null,
  area,
}: {
  city: string;
  other: string;
  listingType: ListingType;
  budget: number | null;
  minimumBudget?: number | null;
  area?: string;
}) {
  const params = new URLSearchParams({ listing_type: listingType });
  if (city === "other") {
    if (other.trim()) params.set("q", other.trim());
  } else if (city) params.set("city", city);
  if (area) params.set("area", area);
  if (minimumBudget !== null) params.set("price_min", String(minimumBudget));
  if (budget !== null) params.set("price_max", String(budget));
  return `/properties?${params.toString()}`;
}
