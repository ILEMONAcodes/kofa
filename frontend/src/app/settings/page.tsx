import { CanvasHeader } from "@/components/common/canvas-header";
import { Appearance } from "./appearance";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <main id="main-content" className="editorial-canvas settings-canvas">
      <CanvasHeader backHref="/" backLabel="Back to home" />
      <div className="canvas-intro" data-entrance="left">
        <h1>Settings</h1>
      </div>
      <Appearance />
    </main>
  );
}
