/**
 * The Emmac Beauty mark: a lowercase "e" with a sparkle for glow, on a soft
 * tile. Colours come from CSS (--logo-tile, --logo-ink, --logo-spark), so the
 * same mark works on the cream header and the berry footer.
 */
export function LogoMark({ className = "logo-mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden focusable="false">
      <rect width="64" height="64" rx="18" fill="var(--logo-tile)" />
      <g fill="none" stroke="var(--logo-ink)" strokeWidth="5.5" strokeLinecap="round">
        <path d="M15 35H43" />
        <path d="M43 35A14 14 0 1 0 39.72 44" />
      </g>
      <path
        d="M49 8Q50.2 13.8 56 15Q50.2 16.2 49 22Q47.8 16.2 42 15Q47.8 13.8 49 8Z"
        fill="var(--logo-spark)"
      />
    </svg>
  );
}

/** Mark with the "emmac / BEAUTY" wordmark, as on the shop sign. */
export function Logo() {
  return (
    <>
      <LogoMark />
      <span className="logo-word">
        <span className="logo-name">emmac</span>
        <span className="logo-tag">Beauty</span>
      </span>
    </>
  );
}
