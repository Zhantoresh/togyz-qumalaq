import { Suspense } from "react";
import { Outlet } from "react-router";
import { useDocumentSettings } from "../hooks/useSettings.js";
import { useTranslation } from "../hooks/useTranslation.js";
import Header from "./Header.jsx";
import PageLoader from "./PageLoader.jsx";
import Toasts from "./Toasts.jsx";
import UpdateBanner from "./UpdateBanner.jsx";

// Shared frame of every page: header, the current page (lazy, with a fallback), footer, toasts.
export default function RootLayout() {
  useDocumentSettings();
  const { t } = useTranslation();
  return (
    <div className="app">
      <a className="skip-link" href="#main">
        {t("nav.skip")}
      </a>
      <Header />
      <UpdateBanner />
      <main id="main" className="main">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <footer className="footer">
        <div className="ornament-band" aria-hidden="true" />
        <p>{t("footer.text")}</p>
      </footer>
      <Toasts />
    </div>
  );
}
