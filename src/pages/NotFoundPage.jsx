import { Link } from "react-router";
import { useTranslation } from "../hooks/useTranslation.js";

export default function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <section className="page page--narrow not-found">
      <p className="not-found__code" aria-hidden="true">
        4<span className="not-found__stone" />4
      </p>
      <h1 className="page__title">{t("notFound.title")}</h1>
      <p className="page__lead">{t("notFound.text")}</p>
      <Link to="/" className="btn">
        {t("notFound.home")}
      </Link>
    </section>
  );
}
