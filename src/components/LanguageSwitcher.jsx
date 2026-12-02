import { LANGUAGES } from "../i18n/index.js";
import { useSettings } from "../hooks/useSettings.js";
import { useTranslation } from "../hooks/useTranslation.js";

export default function LanguageSwitcher() {
  const { language, setLanguage } = useSettings();
  const { t } = useTranslation();
  return (
    <div className="lang" role="group" aria-label={t("settings.language")}>
      {LANGUAGES.map((item) => (
        <button
          key={item.code}
          type="button"
          lang={item.code}
          className={`lang__item ${language === item.code ? "is-active" : ""}`}
          aria-pressed={language === item.code}
          title={item.label}
          onClick={() => setLanguage(item.code)}
        >
          {item.short}
        </button>
      ))}
    </div>
  );
}
