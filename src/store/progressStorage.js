import { createProgress } from "../features/progress/progressSlice.js";
import { loadJSON, saveJSON } from "./storage.js";

// Progress in localStorage, one key per owner:
//   "progress:guest"  — played without an account
//   "progress:<uid>"  — a signed-in player
const keyOf = (owner) => `progress:${owner ?? "guest"}`;

// Versions before this change kept everything under "progress" — that becomes the guest's progress.
function migrateOldKey() {
  const old = loadJSON("progress");
  if (old && !loadJSON(keyOf(null))) saveJSON(keyOf(null), old);
  if (old) saveJSON("progress", undefined);
}

export function loadProgress(owner) {
  if (!owner) migrateOldKey();
  return createProgress(loadJSON(keyOf(owner), {}), owner ?? null);
}

export function saveProgress(progress) {
  saveJSON(keyOf(progress.owner), { achievements: progress.achievements, stats: progress.stats });
}

const isEmpty = (progress) => progress.achievements.length === 0 && progress.stats.played === 0;

// Sign in: the account's own progress; if this device has guest progress, it moves into
// this account ONCE and the guest copy is deleted — so the next account does not get it.
export function progressForSignIn(uid) {
  const own = loadProgress(uid);
  const guest = loadProgress(null);
  if (isEmpty(guest)) return own;

  const achievements = [...own.achievements];
  for (const item of guest.achievements) {
    if (!achievements.some((saved) => saved.id === item.id)) achievements.push(item);
  }
  const stats = { ...own.stats };
  for (const key of Object.keys(stats)) stats[key] += guest.stats[key] ?? 0;

  saveJSON(keyOf(null), undefined); // the guest progress now belongs to this account
  const merged = { owner: uid, achievements, stats };
  saveProgress(merged);
  return merged;
}