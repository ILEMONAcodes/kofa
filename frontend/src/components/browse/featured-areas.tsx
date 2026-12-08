import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/common/icon";
import type { Taxonomy } from "@/types/filters";
import { HomeLink } from "./home-link";

const neighbourhoods = [
  { name: "Gwarinpa", image: "/assets/properties/bungalow-kubwa.webp" },
  { name: "Maitama", image: "/assets/properties/duplex-guzape.webp" },
  { name: "Asokoro", image: "/assets/home-architecture.jpg" },
  { name: "Jabi", image: "/assets/home-jabi.jpg" },
];

export function FeaturedAreas({ areas }: { areas: Taxonomy["areas"] }) {
  return (
    <section className="editorial-width editorial-band" aria-labelledby="areas-heading">
      <div className="editorial-band-intro" data-entrance="left" data-enter-on-view="">
        <p className="editorial-kicker">Featured areas</p>
        <h2 id="areas-heading">Abuja neighbourhoods</h2>
        <HomeLink href="/properties?city=Abuja" variant="secondary">Explore all areas <span aria-hidden="true">→</span></HomeLink>
      </div>
      <ul className="editorial-area-grid" data-entrance-group="">
        {neighbourhoods.map(({ name, image }) => {
          const area = areas.find((item) => item.neighbourhood.toLowerCase() === name.toLowerCase());
          const filter = new URLSearchParams(area ? { area: area.slug } : { city: "Abuja", q: name });
          return (
            <li key={name} data-entrance="center" data-enter-on-view="">
              <Link className="editorial-area-card" href={`/properties?${filter}`} aria-label={`Explore ${name}`}>
                <Image src={image} alt="" fill unoptimized sizes="(min-width: 1200px) 205px, 25vw" className="home-cover" />
                <span><Icon name="location" /> {name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
