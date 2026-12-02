import { useCallback } from "react";
import { useSelector } from "react-redux";
import { translate } from "../i18n/index.js";
import { selectLanguage } from "../features/settings/settingsSlice.js";

// const { t, language } = useTranslation();
// t("home.title") / t("game.turnOf", { name }) / t("common.stones", { count: 5 })
export function useTranslation() {
  const language = useSelector(selectLanguage);
  const t = useCallback((key, params) => translate(language, key, params), [language]);
  return { t, language };
}
