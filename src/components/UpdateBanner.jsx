import { useAppUpdate } from "../hooks/useAppUpdate.js";
import { useTranslation } from "../hooks/useTranslation.js";

// A new version was deployed and is downloaded: one click switches to it.
export default function UpdateBanner() {
  const { updateAvailable, applyUpdate } = useAppUpdate();
  const { t } = useTranslation();
  if (!updateAvailable) return null;
  return (
    <div className="update-banner" role="status">
      <span>{t("pwa.updateReady")}</span>
      <button type="button" className="btn btn--small" onClick={applyUpdate}>
        {t("pwa.update")}
      </button>
    </div>
  );
}
