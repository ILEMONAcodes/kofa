import Image from "next/image";
import Link from "next/link";
import { AccountEntry } from "@/components/access/account-entry";
import { Icon } from "@/components/common/icon";
import { AssistantTrigger } from "@/components/features/assistant/trigger";

export function MarketplaceHeader({ browse = false }: { browse?: boolean }) {
  return (
    <header className="desktop-only marketplace-header">
      <div className="marketplace-header-inner">
        <Link href="/" className="marketplace-brand" aria-label="Kof’a home">
          <Image src="/assets/kofa-logo.svg" width={118} height={38} alt="Kof’a" />
        </Link>
        <nav aria-label="Main navigation" className="marketplace-nav">
          <Link href="/properties?listing_type=sale&city=Abuja">Buy</Link>
          <Link href="/properties?listing_type=rent&city=Abuja">Rent</Link>
          <Link href="/properties" aria-current={browse ? "page" : undefined}>Explore</Link>
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/list-your-property">For property owners</Link>
          <Link href="/#verification-at-kofa">About Kof’a</Link>
        </nav>
        <div className="marketplace-header-actions">
          <Link href="/properties?city=Abuja" className="marketplace-region">
            <Icon name="location" /> Abuja
          </Link>
          <AssistantTrigger />
          <AccountEntry showRegistration />
        </div>
      </div>
    </header>
  );
}
