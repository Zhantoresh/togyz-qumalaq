import { useTranslation } from "../hooks/useTranslation.js";

// Fallback while a lazy page is downloading: nine stones rolling into place.
export default function PageLoader() {
  const { t } = useTranslation();
  return (
    <div className="page-loader" role="status">
      <div className="page-loader__stones" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} style={{ animationDelay: `${i * 0.08}s` }} />
        ))}
      </div>
      <span className="visually-hidden">{t("common.loading")}</span>
    </div>
  );
}
