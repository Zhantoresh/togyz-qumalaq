import { useRef } from "react";
import { HOLES, holeNumber, pitIndex, sideOf } from "../engine/togyz.js";
import { useTranslation } from "../hooks/useTranslation.js";
import Stones from "./Stones.jsx";

// The board — a presentational component: it gets the numbers and callbacks as props
// and knows nothing about Redux (the rules tutorial uses it with its own little positions).
//
// Layout (counter-clockwise sowing from the viewer's side):
//   wide screens: opponent holes 9…1 on top, qazans in the middle, your holes 1…9 at the bottom
//   phones:       opponent holes 1…9 in the left column, qazans in the middle, your holes 9…1 on the right
// Each pit gets its grid place for both layouts as CSS variables; a media query picks one.
export default function Board({
  pits,
  qazans,
  tuzdyk,
  perspective = 0, // the side shown at the bottom / on the right
  turn = 0,
  legalMoves = [], // holes (1..9) of `turn` that can be played now
  onPlay,
  active = null, // { pit, kind } — the sowing animation step
  hand = 0, // stones still in the hand during the animation
  lastMove = null, // { player, hole, landingPit }
  highlight = [], // pit indexes to point at (tutorial)
  names = ["", ""],
  compact = false,
  theme = "walnut",
}) {
  const { t } = useTranslation();
  const boardRef = useRef(null);
  const top = 1 - perspective;

  const lastFrom = lastMove ? pitIndex(lastMove.player, lastMove.hole) : -1;
  const lastTo = lastMove?.landingPit ?? -1;

  // arrow keys move between playable holes, Enter / Space plays (native button behaviour)
  function handleKeyDown(event) {
    const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
    if (!keys.includes(event.key) || legalMoves.length === 0) return;
    const buttons = [...boardRef.current.querySelectorAll("button.pit:not(:disabled)")];
    if (buttons.length === 0) return;
    event.preventDefault();
    const index = buttons.indexOf(document.activeElement);
    const forward = event.key === "ArrowRight" || event.key === "ArrowUp";
    const next = index === -1 ? 0 : (index + (forward ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next].focus();
  }

  function renderPit(pit) {
    const side = sideOf(pit);
    const hole = holeNumber(pit);
    const count = pits[pit];
    const isTop = side === top;
    const owner = tuzdyk[0] === pit ? 0 : tuzdyk[1] === pit ? 1 : -1;
    const playable = side === turn && legalMoves.includes(hole) && Boolean(onPlay);
    const classes = [
      "pit",
      isTop ? "pit--top" : "pit--bottom",
      `pit--side${side}`,
      playable && "pit--playable",
      owner !== -1 && `pit--tuzdyk pit--tuzdyk${owner}`,
      active?.pit === pit && `pit--${active.kind}`,
      (pit === lastFrom || pit === lastTo) && !active && "pit--last",
      pit === lastFrom && !active && "pit--last-from",
      highlight.includes(pit) && "pit--highlight",
    ]
      .filter(Boolean)
      .join(" ");

    // grid places: wide (row/col) and phone (row/col)
    const style = {
      "--h-row": isTop ? 1 : 3,
      "--h-col": isTop ? HOLES + 1 - hole : hole,
      "--v-row": isTop ? hole : HOLES + 1 - hole,
      "--v-col": isTop ? 1 : 3,
    };
    const label =
      owner !== -1
        ? t("board.tuzdykLabel", { hole, name: names[owner] || t(`board.side${owner}`) })
        : t("board.holeLabel", { hole, count });

    const content = (
      <>
        <span className="pit__number" aria-hidden="true">
          {hole}
        </span>
        <span className="pit__well" aria-hidden="true">
          {owner !== -1 ? <span className="pit__tuzdyk-mark">✦</span> : <Stones count={count} seed={pit} />}
        </span>
        <span className="pit__count" aria-hidden="true">
          {owner !== -1 ? "X" : count}
        </span>
        {active?.pit === pit && hand > 0 && (
          <span className="pit__hand" aria-hidden="true">
            {hand}
          </span>
        )}
      </>
    );

    return onPlay && side === turn ? (
      <button
        key={pit}
        type="button"
        className={classes}
        style={style}
        disabled={!playable}
        onClick={() => onPlay(hole)}
        aria-label={label}
      >
        {content}
      </button>
    ) : (
      <div key={pit} className={classes} style={style} role="img" aria-label={label}>
        {content}
      </div>
    );
  }

  const allPits = Array.from({ length: HOLES * 2 }, (_, pit) => pit);

  return (
    <div
      ref={boardRef}
      className={`board board--${theme} ${compact ? "board--compact" : ""}`}
      onKeyDown={handleKeyDown}
      role="group"
      aria-label={t("board.label")}
    >
      {allPits.map(renderPit)}
      <div className="board__qazans">
        {[top, perspective].map((side) => (
          <div
            key={side}
            className={`qazan qazan--side${side} ${side === top ? "qazan--top" : "qazan--bottom"} ${
              turn === side ? "qazan--turn" : ""
            }`}
            role="img"
            aria-label={t("board.qazanLabel", { name: names[side] || t(`board.side${side}`), count: qazans[side] })}
          >
            <span className="qazan__name">{names[side] || t(`board.side${side}`)}</span>
            <span className="qazan__stones" aria-hidden="true">
              <Stones count={qazans[side]} seed={side + 40} max={90} loose />
            </span>
            <span className="qazan__count">{qazans[side]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
