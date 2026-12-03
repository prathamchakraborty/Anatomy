// "Anatomy" logo: an accent tile with a bone, plus the wordmark.
export function LogoMark({ size = 36 }) {
  return (
    <svg
      className="logo-mark"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
    >
      <rect x="4" y="5" width="42" height="42" rx="13" fill="var(--shadow)" />
      <rect x="2" y="2" width="42" height="42" rx="13" fill="var(--accent)" stroke="var(--shadow)" strokeWidth="2.5" />
      <g transform="rotate(-42 23 23)" fill="var(--accent-ink)">
        <rect x="9.5" y="19.6" width="27" height="6.8" rx="3.4" />
        <circle cx="10" cy="18.6" r="4.6" />
        <circle cx="10" cy="27.4" r="4.6" />
        <circle cx="36" cy="18.6" r="4.6" />
        <circle cx="36" cy="27.4" r="4.6" />
      </g>
    </svg>
  );
}

export default function Logo({ size = 36 }) {
  return (
    <span className="logo">
      <LogoMark size={size} />
      <span className="logo-word">Anatomy</span>
    </span>
  );
}
