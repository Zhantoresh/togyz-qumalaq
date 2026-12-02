// localStorage helpers that never throw (private mode, blocked storage, bad JSON).
const PREFIX = "togyz-qumalaq:";

export function loadJSON(key, fallback = undefined) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function saveJSON(key, value) {
  try {
    if (value === undefined) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // storage full or unavailable: the app keeps working without saving
  }
}
