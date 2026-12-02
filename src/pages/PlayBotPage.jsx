import { useState } from "react";
import { Link } from "react-router";
import GameOverDialog from "../components/GameOverDialog.jsx";
import GameScreen from "../components/GameScreen.jsx";
import StateMessage from "../components/StateMessage.jsx";
import { BOT_LEVELS } from "../engine/ai.js";
import { useAuth } from "../hooks/useAuth.js";
import { useBotTurn, useGame } from "../hooks/useGame.js";
import { useGameRecorder } from "../hooks/useGameRecorder.js";
import { useSettings } from "../hooks/useSettings.js";
import { useTranslation } from "../hooks/useTranslation.js";

const BOT_FACES = { easy: "🐑", medium: "🐎", hard: "🦅" };

export default function PlayBotPage() {
  const game = useGame();
  const { botLevel, setBotLevel } = useSettings();
  const [setupOpen, setSetupOpen] = useState(game.game.mode !== "bot");

  if (setupOpen || game.game.mode !== "bot") {
    return (
      <BotSetup
        level={botLevel}
        onLevel={setBotLevel}
        onStart={(humanSide) => {
          game.start({ mode: "bot", botLevel, humanSide });
          setSetupOpen(false);
        }}
        canContinue={game.game.mode === "bot" && !game.over.over && game.game.moves.length > 0}
        onContinue={() => setSetupOpen(false)}
      />
    );
  }
  return <BotGame game={game} onNewGame={() => setSetupOpen(true)} />;
}

function BotSetup({ level, onLevel, onStart, canContinue, onContinue }) {
  const { t } = useTranslation();
  const [side, setSide] = useState("first");

  function handleSubmit(event) {
    event.preventDefault();
    const humanSide = side === "first" ? 0 : side === "second" ? 1 : Math.round(Math.random());
    onStart(humanSide);
  }

  return (
    <section className="page page--narrow setup">
      <h1 className="page__title">{t("bot.title")}</h1>
      <p className="page__lead">{t("bot.lead")}</p>
      {canContinue && (
        <StateMessage type="info" title={t("bot.unfinished")} action={<button className="btn" onClick={onContinue}>{t("bot.continue")}</button>} />
      )}
      <form className="setup__form" onSubmit={handleSubmit}>
        <fieldset className="choice-group">
          <legend>{t("bot.level")}</legend>
          <div className="choice-cards">
            {BOT_LEVELS.map((item) => (
              <label key={item} className={`choice-card ${level === item ? "is-checked" : ""}`}>
                <input type="radio" name="level" value={item} checked={level === item} onChange={() => onLevel(item)} />
                <span className="choice-card__icon" aria-hidden="true">
                  {BOT_FACES[item]}
                </span>
                <span className="choice-card__title">{t(`bot.levels.${item}.title`)}</span>
                <span className="choice-card__text">{t(`bot.levels.${item}.text`)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="choice-group">
          <legend>{t("bot.side")}</legend>
          <div className="segmented">
            {["first", "second", "random"].map((item) => (
              <label key={item} className={side === item ? "is-checked" : ""}>
                <input type="radio" name="side" value={item} checked={side === item} onChange={() => setSide(item)} />
                {t(`bot.sides.${item}`)}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="btn btn--big">
          {t("bot.start")}
        </button>
      </form>
    </section>
  );
}

function BotGame({ game, onNewGame }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [dialogClosed, setDialogClosed] = useState(null); // id of the game whose dialog was closed
  useBotTurn();

  const { humanSide, botLevel } = game.game;
  const botSide = 1 - humanSide;
  const botName = t("bot.name", { level: t(`bot.levels.${botLevel}.title`) });
  const me = user?.displayName ?? t("game.you");
  const names = humanSide === 0 ? [me, botName] : [botName, me];
  const summary = useGameRecorder({ mySide: humanSide, opponentName: botName });

  const turn = game.position.turn;
  const status = (side) => {
    if (game.over.over) return "";
    if (side === botSide && game.bot.status === "thinking") return t("bot.thinking");
    if (turn === side && !game.animating) return side === humanSide ? t("game.yourTurn") : t("game.botTurn");
    return "";
  };
  const players = [0, 1].map((side) => ({
    name: names[side],
    stones: game.display.qazans[side],
    active: turn === side && !game.over.over,
    status: status(side),
    avatar: side === botSide ? BOT_FACES[botLevel] : undefined,
    photoURL: side === humanSide ? user?.photoURL : undefined,
  }));

  const showDialog = game.over.over && !game.animating && dialogClosed !== game.game.id;
  const outcome = game.over.winner === null ? "draw" : game.over.winner === humanSide ? "win" : "loss";

  return (
    <section className="page page--game">
      <GameScreen
        perspective={humanSide}
        players={players}
        movePairs={game.movePairs}
        banner={
          game.bot.status === "failed" ? (
            <StateMessage type="error" title={t("bot.failed")} action={<button className="btn btn--small" onClick={game.retryBot}>{t("common.retry")}</button>} />
          ) : null
        }
        board={{
          pits: game.display.pits,
          qazans: game.display.qazans,
          tuzdyk: game.display.tuzdyk,
          turn: game.animating ? game.game.animation.player : turn,
          legalMoves: game.legalMoves,
          onPlay: game.playHole,
          active: game.active,
          hand: game.hand,
          lastMove: game.lastMove,
        }}
        controls={
          <>
            <button type="button" className="btn btn--ghost" onClick={game.undo} disabled={game.game.moves.length === 0 || game.bot.status === "thinking" || game.animating}>
              ↶ {t("game.undo")}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => game.resign(humanSide)} disabled={game.over.over}>
              ⚑ {t("game.resign")}
            </button>
            <button type="button" className="btn" onClick={onNewGame}>
              {t("game.newGame")}
            </button>
          </>
        }
      />
      {showDialog && (
        <GameOverDialog
          outcome={outcome}
          reason={game.over.reason}
          score={game.position.qazans}
          names={names}
          achievements={summary.newAchievements}
          onClose={() => setDialogClosed(game.game.id)}
        >
          <button type="button" className="btn" onClick={() => game.start({ mode: "bot", botLevel, humanSide })}>
            {t("over.playAgain")}
          </button>
          <button type="button" className="btn btn--ghost" onClick={onNewGame}>
            {t("over.changeSettings")}
          </button>
          <Link to="/" className="btn btn--ghost">
            {t("over.menu")}
          </Link>
        </GameOverDialog>
      )}
    </section>
  );
}
