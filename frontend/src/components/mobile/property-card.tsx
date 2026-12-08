import { verificationLabel, availabilityLabel } from "@/lib/public-property";
import Image from "next/image";
import Link from "next/link";
import type { HomeListing } from "@/components/browse/home-content";
import { listingPrice, furnishingLabel } from "@/lib/property-presentation";
import { propertyDetailHref } from "@/lib/property-navigation";
export function MobilePropertyCard({
  property,
  image,
  imageAlt,
  query = "",
}: {
  property: HomeListing;
  image?: string;
  imageAlt?: string;
  query?: string;
}) {
  const href = propertyDetailHref(
    property.slug,
    query ? `/properties?${query}` : undefined,
  );
  return (
    <article className="mobile-property-card" data-entrance="center" data-enter-on-view="">
      <Image
        src={image ?? property.image}
        alt={imageAlt ?? property.alt}
        fill
        unoptimized
        sizes="350px"
        className="home-cover"
      />
      <div className="home-card-gradient" />
      <Link className="home-verification-badge" href={`${href}#verification`}>
        {verificationLabel(property.verified_at)}
      </Link>
      <div className="home-card-copy">
        <h3 className="text-home-card">
          <Link className="property-card-link" href={href}>
            {property.title}
          </Link>
        </h3>
        <p className="text-home-card">{listingPrice(property.price)}</p>
        <p className="text-sm">
          {property.bedrooms} bed · {property.bathrooms} bath ·{" "}
          {furnishingLabel[property.furnishing]}
        </p>
        <p className="text-sm">{property.location}</p>
        <Link className="text-home-caption" href={href}>
          {availabilityLabel(property.availability_status)} · View property ↗
        </Link>
      </div>
    </article>
  );
}
