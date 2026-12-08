"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/common/input";
import { Dropdown } from "@/components/common/dropdown";
import { Button } from "@/components/common/button";
import { Icon } from "@/components/common/icon";
import { parseMoneyInput } from "@/lib/formatters/money";
import { homeSearchHref } from "@/lib/home-search";
import type { ListingType } from "@/types/property";
import type { Taxonomy } from "@/types/filters";

type BudgetField = "min" | "max";
type Errors = Partial<Record<BudgetField | "location", string>>;

export function HomeSearch({ areas }: { areas: Taxonomy["areas"] }) {
  const router = useRouter();
  const [location, setLocation] = useState("");
  const [listingType, setListingType] = useState<ListingType>("rent");
  const [errors, setErrors] = useState<Errors>({});

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const other = String(data.get("other") ?? "").trim();
    const nextErrors: Errors = {};
    const readPrice = (name: BudgetField) => {
      try {
        return parseMoneyInput(String(data.get(name) ?? ""));
      } catch {
        nextErrors[name] = "Enter a valid price in naira.";
        return null;
      }
    };
    const min = readPrice("min");
    const max = readPrice("max");
    if (min !== null && max !== null && min > max)
      nextErrors.max = "Use a maximum at least as high as the minimum.";
    if (location === "other" && !other) nextErrors.location = "Enter a location.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const area = areas.find((item) => item.slug === location);
    router.push(homeSearchHref({
      city: location === "other" ? "other" : area?.city ?? "Abuja",
      area: area?.slug,
      other,
      listingType,
      minimumBudget: min,
      budget: max,
    }));
  }

  return (
    <form id="find-a-home" className="hero-search" data-entrance="center" data-entrance-delay="2" aria-label="Search properties" onSubmit={submit} onChange={() => setErrors({})}>
      <div className="hero-search-modes" role="group" aria-label="Rent or buy">
        {(["rent", "sale"] as const).map((type) => (
          <Button
            key={type}
            variant={listingType === type ? "primary" : "subtle"}
            aria-pressed={listingType === type}
            onClick={() => setListingType(type)}
          >
            <Icon name="home" />
            {type === "rent" ? "Rent" : "Buy"}
          </Button>
        ))}
      </div>
      <div className="hero-search-fields">
        <Dropdown
          label="Location"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          options={[
            { value: "", label: "Abuja" },
            ...areas.map(({ slug, neighbourhood }) => ({ value: slug, label: neighbourhood })),
            { value: "other", label: "Other location" },
          ]}
        />
        <Input name="min" label="Min price" aria-describedby="hero-price-period" inputMode="decimal" placeholder="Any minimum" error={errors.min} />
        <Input name="max" label="Max price" aria-describedby="hero-price-period" inputMode="decimal" placeholder="Any maximum" error={errors.max} />
        <Button type="submit"><Icon name="search" /> Search properties</Button>
        {location === "other" && (
          <div className="hero-search-other">
            <Input name="other" label="Specify your location" placeholder="Neighbourhood or preference" error={errors.location} />
          </div>
        )}
        <p className="hero-search-period" id="hero-price-period">
          {listingType === "rent" ? "Annual rent in naira" : "Purchase price in naira"}
        </p>
      </div>
    </form>
  );
}
