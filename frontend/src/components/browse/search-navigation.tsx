import { MobileHeader } from "@/components/mobile/app-shell";
import { MarketplaceHeader } from "./marketplace-header";

export function SearchNavigation({ detail = false }: { detail?: boolean }) {
  return (
    <>
      <MobileHeader back={detail ? "/properties" : undefined} />
      <MarketplaceHeader browse={!detail} />
    </>
  );
}
