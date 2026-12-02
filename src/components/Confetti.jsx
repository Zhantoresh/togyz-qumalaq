import { useMemo } from "react";

// A celebration of falling stones and ornament pieces (pure CSS animation, hidden with reduced motion).
export default function Confetti({ pieces = 36 }) {
  const items = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => ({
        left: (i * 37) % 100,
        delay: ((i * 53) % 100) / 60,
        duration: 2.4 + ((i * 29) % 100) / 70,
        kind: i % 3,
      })),
    [pieces],
  );
  return (
    <div className="confetti" aria-hidden="true">
      {items.map((item, i) => (
        <span
          key={i}
          className={`confetti__piece confetti__piece--${item.kind}`}
          style={{ left: `${item.left}%`, animationDelay: `${item.delay}s`, animationDuration: `${item.duration}s` }}
        />
      ))}
    </div>
  );
}
