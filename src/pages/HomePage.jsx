import { useEffect, useState } from "react";
import { Link } from "react-router";
import Board from "../components/Board.jsx";
import { OrnamentBand } from "../components/Ornament.jsx";
import { chooseMove } from "../engine/ai.js";
import { applyMove, createInitialState } from "../engine/togyz.js";
import { useAuth } from "../hooks/useAuth.js";
import { prefersReducedMotion } from "../hooks/useSowingAnimation.js";
import { useSettings } from "../hooks/useSettings.js";
import { useTranslation } from "../hooks/useTranslation.js";
import { firebaseEnabled } from "../services/firebase.js";
import { loadSavedGame } from "../store/persist.js";

// A silent demo game on the start screen: two easy bots play each other forever.
function useDemoGame() {
  const [demo, setDemo] = useState(() => ({ position: createInitialState(), lastMove: null }));
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const timer = setInterval(() => {
      setDemo((old) => {
        if (old.position.result) return { position: createInitialState(), lastMove: null };
        const { hole } = chooseMove(old.position, "medium");
        const { state, move } = applyMove(old.position, hole);
        return { position: state, lastMove: move };
      });
    }, 1400);
    return () => clearInterval(timer);
  }, []);
  return demo;
}

export default function HomePage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { boardTheme } = useSettings();
  const demo = useDemoGame();
  const [saved] = useState(() => loadSavedGame());
  const unfinished = saved && !saved.position.result;

  const modes = [
    { to: "/play/bot", icon: "🦅", title: t("home.modes.bot.title"), text: t("home.modes.bot.text") },
    { to: "/play/local", icon: "🤝", title: t("home.modes.local.title"), text: t("home.modes.local.text") },
    {
      to: "/online",
      icon: "🌐",
      title: t("home.modes.online.title"),
      text: firebaseEnabled ? (user ? t("home.modes.online.text") : t("home.modes.online.login")) : t("errors.notConfigured"),
    },
    { to: "/rules", icon: "📜", title: t("home.modes.rules.title"), text: t("home.modes.rules.text") },
  ];

  return (
    <div className="home">
      <section className="hero">
        <div className="hero__text">
          <p className="hero__eyebrow">{t("home.eyebrow")}</p>
          <h1 className="hero__title">
            <span lang="kk">Тоғызқұмалақ</span>
          </h1>
          <p className="hero__lead">{t("home.lead")}</p>
          <div className="hero__actions">
            <Link to="/play/bot" className="btn btn--big">
              {t("home.playNow")}
            </Link>
            <Link to="/rules" className="btn btn--big btn--ghost">
              {t("home.learn")}
            </Link>
          </div>
        </div>
        <div className="hero__board" aria-hidden="true">
          <Board
            pits={demo.position.pits}
            qazans={demo.position.qazans}
            tuzdyk={demo.position.tuzdyk}
            turn={demo.position.turn}
            lastMove={demo.lastMove}
            names={["", ""]}
            theme={boardTheme}
            compact
          />
        </div>
      </section>

      <OrnamentBand />

      {unfinished && (
        <Link to={saved.mode === "bot" ? "/play/bot" : "/play/local"} className="continue-card">
          <span aria-hidden="true">▶</span>
          <span>
            <strong>{t("home.continue")}</strong>
            <small>
              {t(saved.mode === "bot" ? "home.modes.bot.title" : "home.modes.local.title")} · {t("home.movesPlayed", { count: saved.moves.length })}
            </small>
          </span>
        </Link>
      )}

      <section className="modes" aria-label={t("home.modesLabel")}>
        {modes.map((mode) => (
          <Link key={mode.to} to={mode.to} className="mode-card">
            <span className="mode-card__icon" aria-hidden="true">
              {mode.icon}
            </span>
            <span className="mode-card__title">{mode.title}</span>
            <span className="mode-card__text">{mode.text}</span>
          </Link>
        ))}
      </section>

      <section className="facts">
        <h2>{t("home.factsTitle")}</h2>
        <ul>
          {["nine", "stones", "tuzdyk", "math"].map((fact) => (
            <li key={fact}>
              <strong>{t(`home.facts.${fact}.title`)}</strong>
              <span>{t(`home.facts.${fact}.text`)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
