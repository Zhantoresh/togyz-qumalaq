import en from "./en.js";
import kk from "./kk.js";
import ru from "./ru.js";

// Small i18n without a library: one dictionary per language with the same keys.
//   t("game.turn", { name: "Aru" })        → "Aru's turn"         ({name} placeholders)
//   t("common.stones", { count: 5 })        → "5 stones"           (plural forms by Intl.PluralRules)
// A missing key falls back to English, then to the key itself.

export const LANGUAGES = [
  { code: "kk", label: "Қазақша", short: "ҚАЗ" },
  { code: "ru", label: "Русский", short: "РУС" },
  { code: "en", label: "English", short: "ENG" },
];

const DICTIONARIES = { kk, ru, en };
export const DEFAULT_LANGUAGE = "kk";

const pluralRules = {};
function pluralForm(language, count) {
  pluralRules[language] ??= new Intl.PluralRules(language);
  return pluralRules[language].select(count); // "one" | "few" | "many" | "other"
}

function lookup(dictionary, key) {
  return key.split(".").reduce((node, part) => (node == null ? undefined : node[part]), dictionary);
}

export function translate(language, key, params = {}) {
  let value = lookup(DICTIONARIES[language], key);
  if (value === undefined) value = lookup(en, key);
  if (value === undefined) return key;

  // plural: { one: "…", few: "…", many: "…", other: "…" }
  if (typeof value === "object" && "count" in params) {
    value = value[pluralForm(language, params.count)] ?? value.other;
  }
  if (typeof value !== "string") return key;
  return value.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
}

// First visit: the browser language if we have it, otherwise Kazakh.
export function detectLanguage() {
  const preferred = typeof navigator === "undefined" ? [] : navigator.languages ?? [navigator.language];
  for (const tag of preferred) {
    const code = String(tag).slice(0, 2).toLowerCase();
    if (code in DICTIONARIES) return code;
  }
  return DEFAULT_LANGUAGE;
}

export const isLanguage = (code) => code in DICTIONARIES;
