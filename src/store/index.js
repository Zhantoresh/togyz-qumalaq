import { configureStore } from "@reduxjs/toolkit";
import gameReducer from "../features/game/gameSlice.js";
import progressReducer from "../features/progress/progressSlice.js";
import roomReducer from "../features/room/roomSlice.js";
import settingsReducer, { createSettings } from "../features/settings/settingsSlice.js";
import toastsReducer from "../features/ui/toastsSlice.js";
import { loadSavedGame, startPersisting } from "./persist.js";
import { loadProgress } from "./progressStorage.js";
import { loadJSON } from "./storage.js";

// One Redux store for the client state of the game:
//   game      — the board being played (vs Bot, Pass & Play, local copy of an online game)
//   room      — the online room (real-time document + actions)
//   settings  — language, sound, board theme, appearance, bot level
//   progress  — achievements and local stats of the current player (guest or account)
//   toasts    — pop-up messages
// Server data that is only read (leaderboard, profiles, history) is NOT here — it lives in TanStack Query.
export function makeStore() {
  const savedGame = loadSavedGame();
  const store = configureStore({
    reducer: {
      game: gameReducer,
      room: roomReducer,
      settings: settingsReducer,
      progress: progressReducer,
      toasts: toastsReducer,
    },
    preloadedState: {
      settings: createSettings(loadJSON("settings", {})),
      // start as a guest; AuthProvider switches to the account's progress after sign-in
      progress: loadProgress(null),
      ...(savedGame && { game: savedGame }),
    },
  });
  startPersisting(store);
  return store;
}

export const store = makeStore();