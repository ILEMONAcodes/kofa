const paths = {
  back: "M20 12H4m7-7-7 7 7 7",
  search: "M16.5 16.5 21 21 M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0z",
  location: "M20 10c0 5-8 11-8 11s-8-6-8-11a8 8 0 1 1 16 0z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  shield: "M12 22c5-3 8-6 8-10V5l-8-3-8 3v7c0 4 3 7 8 10z M8.5 12l2.5 2.5 4.5-5",
  chat: "M21 11.5a8.5 8.5 0 0 1-8.5 8.5H5l1.7-3.3A8.5 8.5 0 1 1 21 11.5z M9 10h7m-7 4h5",
  mail: "M3 5h18v14H3z M3 6l9 7 9-7",
  lock: "M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4 M12 15v2",
  eye: "M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  eyeOff: "M3 3l18 18 M10 6.2a11 11 0 0 1 2-.2c6 0 10 6 10 6a15 15 0 0 1-3 3.2 M6.7 7.6A17 17 0 0 0 2 12s4 6 10 6c1.5 0 2.8-.3 4-.8",
  home: "M3 11l9-8 9 8 M5 10v10h5v-6h4v6h5V10",
  sun: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5 M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0z",
  moon: "M20.9 14.4A9 9 0 0 1 9.6 3.1a9 9 0 1 0 11.3 11.3z",
};

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
