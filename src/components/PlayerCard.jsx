import { WIN_SCORE } from "../engine/togyz.js";
import { useTranslation } from "../hooks/useTranslation.js";

// One player: name, avatar, stones in the qazan with progress to 82, and what they are doing now.
export default function PlayerCard({ name, side, stones, active, status, avatar, photoURL, online, timer, rating }) {
  const { t } = useTranslation();
  const progress = Math.min(100, Math.round((stones / (WIN_SCORE + 1)) * 100));
  return (
    <div className={`player player--side${side} ${active ? "player--active" : ""}`}>
      <div className="player__avatar" aria-hidden="true">
        {photoURL ? <img src={photoURL} alt="" referrerPolicy="no-referrer" /> : avatar ?? name.slice(0, 1).toUpperCase()}
        {online !== undefined && <span className={`player__presence ${online ? "is-online" : ""}`} />}
      </div>
      <div className="player__info">
        <div className="player__name">
          {name}
          {rating ? <span className="player__rating">{rating}</span> : null}
        </div>
        <div className="player__status" aria-live="polite">
          {status}
          {timer != null && (
            <span className={`player__timer ${timer <= 15 ? "is-low" : ""}`}>
              {Math.floor(timer / 60)}:{String(timer % 60).padStart(2, "0")}
            </span>
          )}
        </div>
        <div
          className="player__progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={WIN_SCORE + 1}
          aria-valuenow={stones}
          aria-label={t("game.progressLabel", { count: stones })}
        >
          <span style={{ width: `${progress}%` }} />
        </div>
      </div>
      <div className="player__score" aria-hidden="true">
        {stones}
        <small>/82</small>
      </div>
    </div>
  );
}
