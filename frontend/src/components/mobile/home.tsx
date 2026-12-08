"use client";
/* eslint-disable @next/next/no-img-element -- Preserve source SVG dimensions. */
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { MobileHeader } from "./app-shell";
import type { HomeListing } from "@/components/browse/home-content";
import { HomeLink } from "@/components/browse/home-link";
import { MobilePropertyCard } from "./property-card";
export function MobileHome({
  properties,
  unavailable = false,
}: {
  properties: HomeListing[];
  unavailable?: boolean;
}) {
  const [mode, setMode] = useState("rent");
  const href = `/properties?listing_type=${mode}&city=Abuja`;
  return (
    <div className="mobile-only mobile-home" data-mobile-node="14:224">
      <MobileHeader />
      <section className="mobile-discover" aria-label="Discover homes">
        <p className="text-home-caption text-primary">FIND YOUR NEXT CHAPTER</p>
        <h1 data-entrance="left">A place to</h1>
        <p className="mobile-serif" data-entrance="left" data-entrance-delay="1">call your own.</p>
        <Link href={href} className="mobile-search-pill" data-entrance="center" data-entrance-delay="2">
          <img
            src="/assets/mobile-search-active.svg"
            width="22"
            height="22"
            alt=""
          />
          <span>Where would you like to live?</span>
        </Link>
        <div className="mobile-rent-buy">
          <button
            aria-pressed={mode === "rent"}
            onClick={() => setMode("rent")}
          >
            Rent
          </button>
          <button
            aria-pressed={mode === "sale"}
            onClick={() => setMode("sale")}
          >
            Buy
          </button>
        </div>
        <div className="mobile-discovery-hero" data-entrance="center" data-entrance-delay="3">
          <Image
            src="/assets/home-architecture.jpg"
            alt="contemporary home at dusk"
            fill
            priority
            unoptimized
            sizes="350px"
            className="home-cover"
          />
          <div className="home-photo-overlay" />
          <div className="mobile-discovery-copy">
            <h2>
              A little more space.
              <br />A fresh beginning.
            </h2>
            <HomeLink href={href} variant="accent">
              Explore homes ↗
            </HomeLink>
          </div>
        </div>
      </section>
      <section className="mobile-home-properties">
        <h2 data-entrance="left" data-enter-on-view="">Places to make yours</h2>
        <p className="text-sm text-muted">Verified listings · Abuja</p>
        {!properties.length && (
          <p role="status">
            {unavailable
              ? "Properties are unavailable right now. Please try again."
              : "New homes will appear here when available."}
          </p>
        )}
        <div className="mobile-card-carousel" data-entrance-group="">
          {properties.map((property) => (
            <MobilePropertyCard key={property.slug} property={property} />
          ))}
        </div>
        <HomeLink href={href}>Explore all properties</HomeLink>
        <aside className="mobile-notice" data-entrance="center" data-enter-on-view="">
          <h3>What was checked?</h3>
          <p>
            Every verified listing shows its checks and date. Verification is
            not a guarantee of legal title.
          </p>
        </aside>
        <p className="text-home-caption text-muted">
          Find the space for your next chapter.
        </p>
        <aside className="mobile-notice" data-entrance="center" data-enter-on-view="">
          <h3>Have a property to list?</h3>
          <p>
            Register your contact details and share your property with our team.
            No landlord account is needed.
          </p>
        </aside>
        <HomeLink href="/list-your-property">List your property</HomeLink>
        <Link href="/settings" className="text-action self-start">Settings</Link>
      </section>
    </div>
  );
}
