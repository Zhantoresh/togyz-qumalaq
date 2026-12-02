import { Navigate, Outlet, useLocation } from "react-router";
import { firebaseEnabled } from "../services/firebase.js";
import { useAuth } from "../hooks/useAuth.js";
import { useOnlineStatus } from "../hooks/useOnlineStatus.js";
import { useTranslation } from "../hooks/useTranslation.js";
import PageLoader from "./PageLoader.jsx";
import StateMessage from "./StateMessage.jsx";

// Protected routes (online play, profile): need a server, a connection and a signed-in user.
// Without login → /login, and back here after signing in (location.state.from).
export default function RequireAuth() {
  const { user, loading } = useAuth();
  const online = useOnlineStatus();
  const location = useLocation();
  const { t } = useTranslation();

  if (!firebaseEnabled) {
    return (
      <section className="page page--narrow">
        <StateMessage type="info" title={t("errors.notConfigured")}>
          {t("errors.notConfiguredText")}
        </StateMessage>
      </section>
    );
  }
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (!online) {
    return (
      <section className="page page--narrow">
        <StateMessage type="offline" title={t("net.offlineTitle")}>
          {t("net.offlineText")}
        </StateMessage>
      </section>
    );
  }
  return <Outlet />;
}
