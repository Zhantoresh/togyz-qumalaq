import { createSlice } from "@reduxjs/toolkit";
import { detectLanguage, isLanguage } from "../../i18n/index.js";
import { BOT_LEVELS } from "../../engine/ai.js";

export const BOARD_THEMES = ["walnut", "felt", "steppe"];
export const APPEARANCES = ["system", "light", "dark"];

export function createSettings(saved = {}) {
  return {
    language: isLanguage(saved.language) ? saved.language : detectLanguage(),
    sound: saved.sound ?? true,
    boardTheme: BOARD_THEMES.includes(saved.boardTheme) ? saved.boardTheme : "walnut",
    appearance: APPEARANCES.includes(saved.appearance) ? saved.appearance : "system",
    botLevel: BOT_LEVELS.includes(saved.botLevel) ? saved.botLevel : "medium",
    flipBoard: saved.flipBoard ?? true, // Pass & Play: turn the board to the player to move
  };
}

const settingsSlice = createSlice({
  name: "settings",
  initialState: createSettings(),
  reducers: {
    languageChanged: (state, action) => {
      if (isLanguage(action.payload)) state.language = action.payload;
    },
    soundToggled: (state) => {
      state.sound = !state.sound;
    },
    boardThemeChanged: (state, action) => {
      if (BOARD_THEMES.includes(action.payload)) state.boardTheme = action.payload;
    },
    appearanceChanged: (state, action) => {
      if (APPEARANCES.includes(action.payload)) state.appearance = action.payload;
    },
    botLevelChanged: (state, action) => {
      if (BOT_LEVELS.includes(action.payload)) state.botLevel = action.payload;
    },
    flipBoardToggled: (state) => {
      state.flipBoard = !state.flipBoard;
    },
  },
});

export const {
  languageChanged,
  soundToggled,
  boardThemeChanged,
  appearanceChanged,
  botLevelChanged,
  flipBoardToggled,
} = settingsSlice.actions;
export default settingsSlice.reducer;

export const selectSettings = (state) => state.settings;
export const selectLanguage = (state) => state.settings.language;
