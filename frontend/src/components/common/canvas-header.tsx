import Image from "next/image";
import Link from "next/link";
import { Icon } from "./icon";

export function CanvasHeader({
  backHref,
  backLabel,
  context,
}: {
  backHref: string;
  backLabel: string;
  context?: string;
}) {
  return (
    <header className="canvas-header">
      <Link className="canvas-back" href={backHref} aria-label={backLabel}>
        <Icon name="back" />
      </Link>
      <Link className="canvas-brand" href="/" aria-label="Kof’a home">
        <Image src="/assets/kofa-logo.svg" alt="Kof’a" width={120} height={39} />
      </Link>
      {context && <span className="canvas-context">{context}</span>}
    </header>
  );
}
