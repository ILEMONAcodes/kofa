import { Icon } from "@/components/common/icon";

const steps = [
  { title: "Search", detail: "Find homes that fit your location and budget.", icon: "search" },
  { title: "Connect", detail: "Express interest and speak to our team.", icon: "chat" },
  { title: "Visit", detail: "Arrange an inspection and see the home in person.", icon: "home" },
] as const;

export function HomeJourney() {
  return (
    <section id="how-it-works" className="editorial-width editorial-band" aria-labelledby="journey-title">
      <div className="editorial-band-intro" data-entrance="left" data-enter-on-view="">
        <p className="editorial-kicker">How it works</p>
        <h2 id="journey-title">From search to viewing</h2>
      </div>
      <ol className="editorial-journey" data-entrance-group="">
        {steps.map(({ title, detail, icon }, index) => (
          <li key={title} data-entrance="center" data-enter-on-view="">
            <span className="editorial-step-number" aria-hidden="true">{index + 1}</span>
            <div><h3>{title}</h3><p>{detail}</p></div>
            <Icon name={icon} />
          </li>
        ))}
      </ol>
    </section>
  );
}
