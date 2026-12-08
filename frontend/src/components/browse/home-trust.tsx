import { Icon } from "@/components/common/icon";
import { HomeLink } from "./home-link";

export function HomeTrust() {
  return (
    <section id="verification-at-kofa" className="editorial-width editorial-trust desktop-art" aria-labelledby="trust-title">
      <div data-entrance="left" data-enter-on-view="">
        <Icon name="shield" />
        <h2 id="trust-title">What Kof’a verifies</h2>
        <p>
          Every verified listing explains which checks were completed and when.
          Verification confirms the checks listed. It is not a guarantee of legal title.
        </p>
      </div>
      <div data-entrance="right" data-enter-on-view="">
        <HomeLink href="/resources/verification" variant="secondary">Understand verification</HomeLink>
      </div>
    </section>
  );
}
