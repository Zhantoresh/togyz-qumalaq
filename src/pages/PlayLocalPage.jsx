import { useState } from "react";
import { Link } from "react-router";
import GameOverDialog from "../components/GameOverDialog.jsx";
import GameScreen from "../components/GameScreen.jsx";
import StateMessage from "../components/StateMessage.jsx";
import { useGame } from "../hooks/useGame.js";
import { useGameRecorder } from "../hooks/useGameRecorder.js";
import { useSettings } from "../hooks/useSettings.js";
import { useTranslation } from "../hooks/useTranslation.js";

const MAX_NAME = 16;

export default function PlayLocalPage() {
  const game = useGame();
  const [setupOpen, setSetupOpen] = useState(game.game.mode !== "local");

  if (setupOpen || game.game.mode !== "local") {
    return (
      <LocalSetup
        initialNames={game.game.mode === "local" ? game.game.names : null}
        canContinue={game.game.mode === "local" && !game.over.over && game.game.moves.length > 0}
        onContinue={() => setSetupOpen(false)}
        onStart={(names) => {
          game.start({ mode: "local", names });
          setSetupOpen(false);
        }}
      />
    );
  }
  return <LocalGame game={game} onNewGame={() => setSetupOpen(true)} />;
}

// A controlled form: the inputs show state, every key press updates it, the submit validates it.
function LocalSetup({ initialNames, canContinue, onContinue, onStart }) {
  const { t } = useTranslation();
  const { flipBoard, toggleFlipBoard } = useSettings();
  const [names, setNames] = useState(initialNames ?? ["", ""]);
  const [error, setError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    const clean = names.map((name, i) => name.trim() || t("local.defaultName", { number: i + 1 }));
    if (clean[0].toLowerCase() === clean[1].toLowerCase()) {
      setError(t("local.sameNames"));
      return;
    }
    onStart(clean);
  }

  return (
    <section className="page page--narrow setup">
      <h1 className="page__title">{t("local.title")}</h1>
      <p className="page__lead">{t("local.lead")}</p>
      {canContinue && (
        <StateMessage type="info" title={t("bot.unfinished")} action={<button className="btn" onClick={onContinue}>{t("bot.continue")}</button>} />
      )}
      <form className="setup__form" onSubmit={handleSubmit} noValidate>
        {[0, 1].map((i) => (
          <label key={i} className="field">
            <span className="field__label">
              <span className={`side-dot side-dot--${i}`} aria-hidden="true" /> {t("local.player", { number: i + 1 })}
              {i === 0 && <small> · {t("local.movesFirst")}</small>}
            </span>
            <input
              type="text"
              value={names[i]}
              maxLength={MAX_NAME}
              placeholder={t("local.defaultName", { number: i + 1 })}
              onChange={(event) => {
                setError("");
                setNames((old) => old.map((value, index) => (index === i ? event.target.value : value)));
              }}
            />
          </label>
        ))}
        {error && (
          <p className="field__error" role="alert">
            {error}
          </p>
        )}
        <label className="switch">
          <input type="checkbox" checked={flipBoard} onChange={toggleFlipBoard} />
          <span>{t("settings.flipBoard")}</span>
        </label>
        <button type="submit" className="btn btn--big">
          {t("local.start")}
        </button>
      </form>
    </section>
  );
}

function LocalGame({ game, onNewGame }) {
  const { t } = useTranslation();
  const { flipBoard } = useSettings();
  const [dialogClosed, setDialogClosed] = useState(null);
  useGameRecorder({ mySide: null });

  const names = game.game.names ?? [t("local.defaultName", { number: 1 }), t("local.defaultName", { number: 2 })];
  const turn = game.position.turn;
  const mover = game.animating ? game.game.animation.player : turn;
  // the board turns to the player to move (after the animation of the previous move)
  const perspective = flipBoard ? mover : 0;

  const players = [0, 1].map((side) => ({
    name: names[side],
    stones: game.display.qazans[side],
    active: turn === side && !game.over.over,
    status: turn === side && !game.over.over && !game.animating ? t("local.turnOf", { name: names[side] }) : "",
  }));

  const showDialog = game.over.over && !game.animating && dialogClosed !== game.game.id;

  return (
    <section className="page page--game">
      <GameScreen
        perspective={perspective}
        players={players}
        movePairs={game.movePairs}
        board={{
          pits: game.display.pits,
          qazans: game.display.qazans,
          tuzdyk: game.display.tuzdyk,
          turn: mover,
          legalMoves: game.legalMoves,
          onPlay: game.playHole,
          active: game.active,
          hand: game.hand,
          lastMove: game.lastMove,
        }}
        controls={
          <>
            <button type="button" className="btn btn--ghost" onClick={game.undo} disabled={game.game.moves.length === 0 || game.animating}>
              ↶ {t("game.undo")}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => game.resign(turn)} disabled={game.over.over}>
              ⚑ {t("local.resign", { name: names[turn] })}
            </button>
            <button type="button" className="btn" onClick={onNewGame}>
              {t("game.newGame")}
            </button>
          </>
        }
      />
      {showDialog && (
        <GameOverDialog
          outcome={game.over.winner === null ? "draw" : "neutral"}
          winnerName={game.over.winner === null ? "" : names[game.over.winner]}
          reason={game.over.reason}
          score={game.position.qazans}
          names={names}
          onClose={() => setDialogClosed(game.game.id)}
        >
          <button type="button" className="btn" onClick={() => game.start({ mode: "local", names: [names[1], names[0]] })}>
            {t("local.rematch")}
          </button>
          <Link to="/" className="btn btn--ghost">
            {t("over.menu")}
          </Link>
        </GameOverDialog>
      )}
    </section>
  );
}
