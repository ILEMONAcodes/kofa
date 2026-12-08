import { publicSearch, publicTaxonomy } from "@/lib/api/public-server";
import { publicCard } from "@/lib/public-property";
export const dynamic = "force-dynamic";
import { MobileHome } from "@/components/mobile/home";
import { Hero } from "@/components/browse/hero";
import { MarketplaceHeader } from "@/components/browse/marketplace-header";
import { FeaturedAreas } from "@/components/browse/featured-areas";
import { FeaturedProperties } from "@/components/browse/featured-properties";
import { HomeJourney } from "@/components/browse/home-journey";
import { HomeTrust } from "@/components/browse/home-trust";
import { HomeFooter } from "@/components/browse/home-footer";
export default async function Home() {
  const [result, taxonomy] = await Promise.all([
    publicSearch("page_size=12"),
    publicTaxonomy(),
  ]);
  const areas = taxonomy.ok ? taxonomy.value.data.areas.filter((area) => area.city === "Abuja") : [];
  const properties = result.ok ? result.value.data.map(publicCard) : [];
  return (
    <div className="home-page editorial-home">
      <MarketplaceHeader />
      <main id="main-content" className="home-main">
        <MobileHome properties={properties} unavailable={!result.ok} />
        <div className="desktop-home-content">
          <Hero areas={areas} />
          <FeaturedAreas areas={areas} />
          <HomeJourney />
          <FeaturedProperties
            properties={properties}
            unavailable={!result.ok}
          />
          <HomeTrust />
        </div>
      </main>
      <HomeFooter />
    </div>
  );
}
