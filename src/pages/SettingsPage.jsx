import { BOT_LEVELS } from "../engine/ai.js";
import { APPEARANCES, BOARD_THEMES } from "../features/settings/settingsSlice.js";
import { LANGUAGES } from "../i18n/index.js";
import { useInstallApp } from "../hooks/useInstallApp.js";
import { useSettings } from "../hooks/useSettings.js";
import { useTranslation } from "../hooks/useTranslation.js";

export default function SettingsPage() {
  const { t } = useTranslation();
  const settings = useSettings();
  const installApp = useInstallApp();

  return (
    <section className="page page--narrow settings">
      <h1 className="page__title">{t("settings.title")}</h1>

      <fieldset className="card settings__group">
        <legend>{t("settings.language")}</legend>
        <div className="segmented">
          {LANGUAGES.map((item) => (
            <label key={item.code} className={settings.language === item.code ? "is-checked" : ""} lang={item.code}>
              <input type="radio" name="language" checked={settings.language === item.code} onChange={() => settings.setLanguage(item.code)} />
              {item.label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="card settings__group">
        <legend>{t("settings.boardTheme")}</legend>
        <div className="theme-swatches">
          {BOARD_THEMES.map((theme) => (
            <label key={theme} className={`swatch swatch--${theme} ${settings.boardTheme === theme ? "is-checked" : ""}`}>
              <input type="radio" name="boardTheme" checked={settings.boardTheme === theme} onChange={() => settings.setBoardTheme(theme)} />
              <span className="swatch__preview" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              {t(`settings.themes.${theme}`)}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="card settings__group">
        <legend>{t("settings.appearance")}</legend>
        <div className="segmented">
          {APPEARANCES.map((value) => (
            <label key={value} className={settings.appearance === value ? "is-checked" : ""}>
              <input type="radio" name="appearance" checked={settings.appearance === value} onChange={() => settings.setAppearance(value)} />
              {t(`settings.appearances.${value}`)}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="card settings__group">
        <legend>{t("settings.game")}</legend>
        <label className="switch">
          <input type="checkbox" checked={settings.sound} onChange={settings.toggleSound} />
          <span>{t("settings.sound")}</span>
        </label>
        <label className="switch">
          <input type="checkbox" checked={settings.flipBoard} onChange={settings.toggleFlipBoard} />
          <span>{t("settings.flipBoard")}</span>
        </label>
        <label className="field">
          <span className="field__label">{t("bot.level")}</span>
          <select value={settings.botLevel} onChange={(event) => settings.setBotLevel(event.target.value)}>
            {BOT_LEVELS.map((level) => (
              <option key={level} value={level}>
                {t(`bot.levels.${level}.title`)}
              </option>
            ))}
          </select>
        </label>
      </fieldset>

      <section className="card settings__group">
        <h2>{t("pwa.installTitle")}</h2>
        {installApp.installed ? (
          <p>✓ {t("pwa.installed")}</p>
        ) : installApp.canInstall ? (
          <>
            <p>{t("pwa.installText")}</p>
            <button type="button" className="btn" onClick={installApp.install}>
              ⬇ {t("pwa.install")}
            </button>
          </>
        ) : (
          <p>{installApp.ios ? t("pwa.iosHint") : t("pwa.browserHint")}</p>
        )}
      </section>
    </section>
  );
}
