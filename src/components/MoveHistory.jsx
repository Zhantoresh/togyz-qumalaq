import { useEffect, useRef } from "react";
import { useTranslation } from "../hooks/useTranslation.js";

// Moves in pairs, like a chess score sheet: "1. 98  73x". Scrolls to the newest move.
export default function MoveHistory({ pairs, names }) {
  const { t } = useTranslation();
  const listRef = useRef(null);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [pairs]);

  return (
    <section className="history" aria-label={t("game.history")}>
      <h2 className="history__title">{t("game.history")}</h2>
      {pairs.length === 0 ? (
        <p className="history__empty">{t("game.noMoves")}</p>
      ) : (
        <ol className="history__list" ref={listRef}>
          <li className="history__head" aria-hidden="true">
            <span>#</span>
            <span>{names[0]}</span>
            <span>{names[1]}</span>
          </li>
          {pairs.map((pair) => (
            <li key={pair.number} className="history__row">
              <span className="history__number">{pair.number}.</span>
              <MoveCell move={pair.first} />
              <MoveCell move={pair.second} />
            </li>
          ))}
        </ol>
      )}
      <p className="history__legend">{t("game.notationHelp")}</p>
    </section>
  );
}

function MoveCell({ move }) {
  if (!move) return <span className="history__move" />;
  return (
    <span className={`history__move ${move.tuzdyk ? "is-tuzdyk" : ""} ${move.captured ? "is-capture" : ""}`}>
      {move.notation}
      {move.captured > 0 && <small>+{move.captured}</small>}
    </span>
  );
}
