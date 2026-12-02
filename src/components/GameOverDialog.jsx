import { useEffect, useRef } from "react";
import { useTranslation } from "../hooks/useTranslation.js";
import { achievementById } from "../services/achievements.js";
import Confetti from "./Confetti.jsx";

// Shown when the game ends. `outcome` is from the viewer's side: "win" | "loss" | "draw" | "neutral"
// (Pass & Play has no single viewer → "neutral", the winner's name is shown).
export default function GameOverDialog({ outcome, winnerName, reason, score, names, achievements = [], ratingChange, children, onClose }) {
  const { t } = useTranslation();
  const dialogRef = useRef(null);

  useEffect(() => {
    dialogRef.current?.focus();
    const onKey = (event) => event.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const title =
    outcome === "win"
      ? t("over.win")
      : outcome === "loss"
        ? t("over.loss")
        : outcome === "draw"
          ? t("over.draw")
          : t("over.winner", { name: winnerName });

  return (
    <div className="modal" role="presentation" onClick={(event) => event.target === event.currentTarget && onClose?.()}>
      {outcome === "win" || outcome === "neutral" ? <Confetti /> : null}
      <div className={`modal__card over over--${outcome}`} role="dialog" aria-modal="true" aria-labelledby="over-title" tabIndex={-1} ref={dialogRef}>
        <div className="over__ornament" aria-hidden="true" />
        <h2 id="over-title" className="over__title">
          {title}
        </h2>
        <p className="over__reason">{t(`over.reason.${reason}`)}</p>
        <div className="over__score">
          <div>
            <span>{names[0]}</span>
            <strong>{score[0]}</strong>
          </div>
          <span className="over__colon">:</span>
          <div>
            <span>{names[1]}</span>
            <strong>{score[1]}</strong>
          </div>
        </div>
        {ratingChange && (
          <p className={`over__rating ${ratingChange.after >= ratingChange.before ? "is-up" : "is-down"}`}>
            {t("over.rating", {
              before: ratingChange.before,
              after: ratingChange.after,
              diff: `${ratingChange.after >= ratingChange.before ? "+" : ""}${ratingChange.after - ratingChange.before}`,
            })}
          </p>
        )}
        {achievements.length > 0 && (
          <div className="over__achievements">
            <h3>{t("over.newAchievements")}</h3>
            <ul>
              {achievements.map((id) => (
                <li key={id}>
                  <span aria-hidden="true">{achievementById(id)?.icon}</span>
                  {t(`achievements.${id}.title`)}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="over__actions">{children}</div>
      </div>
    </div>
  );
}
