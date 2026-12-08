import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/common/icon";
import type { Taxonomy } from "@/types/filters";
import { HomeSearch } from "./home-search";

export function Hero({ areas }: { areas: Taxonomy["areas"] }) {
  return (
    <section className="editorial-hero desktop-art" aria-labelledby="desktop-home-title">
      <picture className="editorial-hero-image">
        <source media="(min-width: 768px)" srcSet="/assets/desktop-home-hero.webp" />
        <Image
          src="/assets/property-placeholder.svg"
          alt=""
          data-entrance="right"
          data-entrance-delay="1"
          fill
          unoptimized
          fetchPriority="high"
          sizes="(min-width: 1440px) 880px, 62vw"
        />
      </picture>
      <div className="editorial-width editorial-hero-content">
        <p className="editorial-hero-label" data-entrance="left"><Icon name="shield" /> Verified listings in Abuja</p>
        <h1 id="desktop-home-title" data-entrance="left" data-entrance-delay="1">A place to call <span>your own.</span></h1>
        <p className="editorial-hero-description" data-entrance="left" data-entrance-delay="2">
          Discover verified homes for rent or sale across Abuja, with clear prices and a team to guide you.
        </p>
        <HomeSearch areas={areas} />
        <div className="editorial-hero-links" data-entrance="center" data-entrance-delay="3">
          <Link href="/#verification-at-kofa"><Icon name="shield" /> What we verify</Link>
          <Link href="/resources/help"><Icon name="chat" /> Speak to our team</Link>
        </div>
      </div>
    </section>
  );
}
