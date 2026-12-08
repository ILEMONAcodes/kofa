import Image from "next/image";
import Link from "next/link";

export function HomeFooter({
  showHelpActions = true,
  nodeId = "28:761",
}: {
  showHelpActions?: boolean;
  nodeId?: string;
}) {
  return (
    <footer className="home-footer desktop-art" data-node-id={nodeId}>
      <div className="editorial-width editorial-footer-inner" data-entrance="center" data-enter-on-view="">
        <Link href="/" aria-label="Kof’a home" className="editorial-footer-brand">
          <Image src="/assets/kofa-logo.svg" alt="Kof’a" width={115} height={38} />
        </Link>
        <nav aria-label="Explore">
          <h2>Explore</h2>
          <Link href="/properties">Find a property</Link>
          <Link href="/list-your-property">List your property</Link>
          <Link href="/resources/verification">Verification</Link>
          <Link href="/resources/fees">Fees</Link>
        </nav>
        <nav aria-label="Help and settings">
          <h2>Help</h2>
          <Link href="/resources/help">Speak to our team</Link>
          {showHelpActions && <Link href="/resources/assistant">AI support</Link>}
          <Link href="/resources/report">Report a listing</Link>
          <Link href="/settings">Settings</Link>
        </nav>
        <nav aria-label="Legal">
          <h2>Legal</h2>
          <Link href="/resources/terms">Terms</Link>
          <Link href="/resources/privacy">Privacy</Link>
        </nav>
      </div>
    </footer>
  );
}
