import { createInitialState } from "../engine/togyz.js";
import { saveProgress } from "./progressStorage.js";
import { loadJSON, saveJSON } from "./storage.js";

// Saves settings, progress and an unfinished offline game to localStorage, so a reload
// (or closing the installed app) continues where the player stopped.
const GAME_KEY = "game";

export function loadSavedGame() {
  const saved = loadJSON(GAME_KEY);
  if (!saved || (saved.mode !== "bot" && saved.mode !== "local")) return null;
  if (!Array.isArray(saved.position?.pits) || saved.position.pits.length !== 18) return null;
  return {
    ...saved,
    animation: null,
    bot: { status: "idle", error: null, requestId: null },
    position: { ...createInitialState(), ...saved.position },
  };
}

export function startPersisting(store) {
  let last = {};
  store.subscribe(() => {
    const { settings, progress, game } = store.getState();
    if (settings !== last.settings) saveJSON("settings", settings);
    if (progress !== last.progress) saveProgress(progress); // under the key of its owner (guest or uid)
    if (game !== last.game && (game.mode === "bot" || game.mode === "local")) {
      // an online game is never saved here (the server has it) and does not erase the saved offline game;
      // the animation and the bot request are temporary — never saved
      saveJSON(GAME_KEY, game.moves.length > 0 ? { ...game, animation: null, bot: undefined } : undefined);
    }
    last = { settings, progress, game };
  });
}