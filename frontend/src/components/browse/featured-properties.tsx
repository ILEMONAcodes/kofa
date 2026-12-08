import { verificationLabel, availabilityLabel } from "@/lib/public-property";
import Image from "next/image";
import Link from "next/link";
import type { HomeListing } from "./home-content";
import { HomeLink } from "./home-link";
import { listingPrice, furnishingLabel } from "@/lib/property-presentation";
export function FeaturedProperties({
  properties,
  unavailable = false,
}: {
  properties: HomeListing[];
  unavailable?: boolean;
}) {
  return (
    <section
      className="home-featured editorial-width"
      data-node-id="28:658"
      aria-labelledby="featured-title"
    >
      <div className="home-featured-heading" data-entrance="left" data-enter-on-view="">
        <h2 id="featured-title">Featured properties</h2>
        <HomeLink href="/properties" variant="secondary">View all properties <span aria-hidden="true">→</span></HomeLink>
      </div>
      {!properties.length && (
        <p role="status">
          {unavailable
            ? "Properties are unavailable right now. Please try again."
            : "New homes will appear here when available."}
        </p>
      )}
      <div className="home-property-grid" data-entrance-group="">
        {properties.slice(0, 3).map((property, index) => (
          <article
            key={property.slug}
            className="home-property-card"
            data-entrance="center"
            data-enter-on-view=""
            data-node-id={["28:677", "28:688", "28:699"][index]}
          >
            <Image
              src={property.image}
              alt={property.alt}
              fill
              sizes="(min-width: 1080px) 360px, 45vw"
              unoptimized
              className="home-cover"
              data-asset-slot={`card-${index + 1}`}
            />
            <div className="home-card-gradient" />
            <Link
              href={`/properties/${property.slug}#verification`}
              className="home-verification-badge"
            >
              {verificationLabel(property.verified_at)}
            </Link>
            <div className="home-card-copy">
              <h3 className="text-home-card">
                <Link
                  className="property-card-link"
                  href={`/properties/${property.slug}`}
                >
                  {property.title}
                </Link>
              </h3>
              <p className="text-home-card">{listingPrice(property.price)}</p>
              <p className="text-sm">
                {property.bedrooms} bed · {property.bathrooms} bath ·{" "}
                {furnishingLabel[property.furnishing]}
              </p>
              <p className="text-sm">{property.location}</p>
              <Link
                className="text-home-caption"
                href={`/properties/${property.slug}`}
              >
                {availabilityLabel(property.availability_status)} · View
                property ↗
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
