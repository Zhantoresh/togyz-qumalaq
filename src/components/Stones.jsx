import { memo } from "react";

// Draws up to `max` stones as small glossy circles. Positions look scattered but are
// deterministic (a tiny pseudo-random generator seeded by the hole), so stones don't jump
// around on every render.
function positions(count, seed, loose) {
  const items = [];
  let value = seed * 9301 + 49297;
  const random = () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
  for (let i = 0; i < count; i += 1) {
    if (loose) {
      // qazan: a long trough, stones spread along it
      items.push({ x: 6 + random() * 88, y: 12 + random() * 76, r: random() * 360 });
    } else {
      // hole: stones in rings from the center
      const ring = i === 0 ? 0 : i < 7 ? 1 : i < 19 ? 2 : 3;
      const inRing = ring === 0 ? 1 : ring === 1 ? 6 : ring === 2 ? 12 : 18;
      const start = ring === 0 ? 0 : ring === 1 ? 1 : ring === 2 ? 7 : 19;
      const angle = ((i - start) / inRing) * Math.PI * 2 + ring * 0.5 + random() * 0.35;
      const distance = ring * 13 + random() * 4;
      items.push({ x: 50 + Math.cos(angle) * distance, y: 50 + Math.sin(angle) * distance, r: random() * 360 });
    }
  }
  return items;
}

function Stones({ count, seed = 0, max = 30, loose = false }) {
  const shown = Math.min(count, max);
  return positions(shown, seed, loose).map((stone, index) => (
    <span
      key={index}
      className="stone"
      style={{ left: `${stone.x}%`, top: `${stone.y}%`, "--stone-rotate": `${stone.r}deg` }}
    />
  ));
}

export default memo(Stones);
