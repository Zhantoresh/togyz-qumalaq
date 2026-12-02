import { useEffect, useState } from "react";

// The current time, refreshed every `intervalMs` — so components never call Date.now() while rendering.
export function useNow(intervalMs = 1000, running = true) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs, running]);
  return now;
}

// Seconds left on the turn timer: counts down from limitMs since startedAt (ms), ticking every second.
// Returns null when there is no running turn.
export function useGameClock(startedAt, limitMs, running = true) {
  const now = useNow(1000, running && Boolean(startedAt));
  if (!running || !startedAt) return null;
  return Math.max(0, Math.ceil((startedAt + limitMs - now) / 1000));
}
