// "Qoshqar muiz" (ram's horn) — the classic Kazakh ornament, drawn as a repeatable SVG band.
// One motif = two spirals curling away from a center stem.
export function OrnamentMotif({ className = "", size = 48 }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path
        d="M24 44 V28 C24 18 14 14 10 20 C6 26 14 32 18 26 C20 23 17 21 15 23 M24 28 C24 18 34 14 38 20 C42 26 34 32 30 26 C28 23 31 21 33 23 M24 28 C20 24 18 18 24 6 C30 18 28 24 24 28"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// A horizontal border of repeated motifs (used under headers and around dialogs).
export function OrnamentBand({ className = "" }) {
  return <div className={`ornament-band ${className}`} aria-hidden="true" />;
}
