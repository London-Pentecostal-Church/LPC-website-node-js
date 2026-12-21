const line = { stroke: "currentColor", strokeWidth: 1.8 };

const ICONS = {
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" {...line} />
      <path d="M8 3v4M16 3v4M3 10h18" {...line} strokeLinecap="round" />
    </>
  ),
  marker: (
    <>
      <path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11Z" {...line} />
      <circle cx="12" cy="10" r="2.6" {...line} />
    </>
  ),
  users: (
    <>
      <path d="M17 20v-1.2A3.8 3.8 0 0 0 13.2 15H10.8A3.8 3.8 0 0 0 7 18.8V20" {...line} strokeLinecap="round" />
      <circle cx="12" cy="8" r="3.2" {...line} />
      <path d="M4 19.5v-.8A3.2 3.2 0 0 1 7 15.5M20 19.5v-.8A3.2 3.2 0 0 0 17 15.5" {...line} strokeLinecap="round" />
    </>
  ),
  play: (
    <>
      <circle cx="12" cy="12" r="9" {...line} />
      <path d="m10 8 6 4-6 4V8Z" {...line} strokeLinejoin="round" />
    </>
  ),
  music: (
    <>
      <path d="M9 18V7l9-2v11" {...line} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="6.5" cy="18" r="2.5" {...line} />
      <circle cx="15.5" cy="16" r="2.5" {...line} />
    </>
  ),
  book: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z" {...line} />
      <path d="M8 7h8M8 11h8" {...line} strokeLinecap="round" />
    </>
  ),
};

/** Outline icon used on cards and quick links. Unknown names show "play". */
export default function Icon({ name }) {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {ICONS[name] || ICONS.play}
    </svg>
  );
}
