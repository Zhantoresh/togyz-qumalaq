import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { useAuth } from "../hooks/useAuth.js";
import { useOnlineStatus } from "../hooks/useOnlineStatus.js";
import { useTranslation } from "../hooks/useTranslation.js";
import LanguageSwitcher from "./LanguageSwitcher.jsx";
import { OrnamentMotif } from "./Ornament.jsx";

export default function Header() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const online = useOnlineStatus();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  // close the phone menu after navigation
  const [path, setPath] = useState(location.pathname);
  if (path !== location.pathname) {
    setPath(location.pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const links = [
    { to: "/", label: t("nav.play"), end: true },
    { to: "/rules", label: t("nav.rules") },
    { to: "/leaderboard", label: t("nav.leaderboard") },
    { to: "/settings", label: t("nav.settings") },
  ];

  return (
    <header className="header">
      <div className="header__inner">
        <Link to="/" className="logo" aria-label={t("app.name")}>
          <OrnamentMotif className="logo__mark" size={34} />
          <span className="logo__text">
            <span className="logo__title">{t("app.short")}</span>
            <span className="logo__subtitle">{t("app.tagline")}</span>
          </span>
        </Link>

        <nav className={`nav ${open ? "is-open" : ""}`} id="main-nav" aria-label={t("nav.label")}>
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className="nav__link">
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="header__tools">
          <span className={`net ${online ? "is-online" : "is-offline"}`} role="status" title={online ? t("net.online") : t("net.offline")}>
            <span className="net__dot" aria-hidden="true" />
            <span className="net__label">{online ? t("net.online") : t("net.offline")}</span>
          </span>
          <LanguageSwitcher />
          {user ? (
            <Link to="/profile" className="avatar-link" aria-label={t("nav.profile")} title={user.displayName}>
              {user.photoURL ? (
                <img src={user.photoURL} alt="" referrerPolicy="no-referrer" />
              ) : (
                <span>{user.displayName.slice(0, 1).toUpperCase()}</span>
              )}
            </Link>
          ) : (
            <Link to="/login" className="btn btn--small btn--ghost header__login">
              {t("nav.login")}
            </Link>
          )}
          <button
            type="button"
            className="burger"
            aria-expanded={open}
            aria-controls="main-nav"
            aria-label={open ? t("nav.close") : t("nav.open")}
            onClick={() => setOpen((value) => !value)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  );
}
