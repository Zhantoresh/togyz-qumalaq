import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  appearanceChanged,
  boardThemeChanged,
  botLevelChanged,
  flipBoardToggled,
  languageChanged,
  selectSettings,
  soundToggled,
} from "../features/settings/settingsSlice.js";

export function useSettings() {
  const dispatch = useDispatch();
  const settings = useSelector(selectSettings);
  return {
    ...settings,
    setLanguage: (code) => dispatch(languageChanged(code)),
    toggleSound: () => dispatch(soundToggled()),
    setBoardTheme: (theme) => dispatch(boardThemeChanged(theme)),
    setAppearance: (value) => dispatch(appearanceChanged(value)),
    setBotLevel: (level) => dispatch(botLevelChanged(level)),
    toggleFlipBoard: () => dispatch(flipBoardToggled()),
  };
}

// Keeps <html lang> and the light/dark appearance in sync with the settings.
export function useDocumentSettings() {
  const { language, appearance } = useSelector(selectSettings);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const root = document.documentElement;
    if (appearance === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", appearance);
  }, [appearance]);
}
