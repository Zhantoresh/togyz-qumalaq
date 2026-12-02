import { useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  animationFinished,
  gameStarted,
  holePlayed,
  moveUndone,
  playerResigned,
  requestBotMove,
} from "../features/game/gameSlice.js";
import {
  selectBotStatus,
  selectCanPlay,
  selectGame,
  selectGameOver,
  selectLastMove,
  selectLegalMoves,
  selectMovePairs,
  selectScore,
} from "../features/game/gameSelectors.js";
import { useSowingAnimation } from "./useSowingAnimation.js";

// Everything a game page needs, for vs Bot and Pass & Play.
// Components get plain values and callbacks — they never see Redux.
export function useGame() {
  const dispatch = useDispatch();
  const game = useSelector(selectGame);
  const legalMoves = useSelector(selectLegalMoves);
  const score = useSelector(selectScore);
  const over = useSelector(selectGameOver);
  const lastMove = useSelector(selectLastMove);
  const movePairs = useSelector(selectMovePairs);
  const canPlay = useSelector(selectCanPlay);
  const bot = useSelector(selectBotStatus);

  const finish = useCallback((id) => dispatch(animationFinished(id)), [dispatch]);
  const animation = useSowingAnimation(game.animation, finish);

  return {
    game,
    position: game.position,
    display: animation.display ?? game.position, // what to draw right now
    active: animation.active,
    hand: animation.hand,
    animating: Boolean(game.animation),
    legalMoves: canPlay ? legalMoves : [],
    canPlay,
    score,
    over,
    lastMove,
    movePairs,
    bot,
    start: (options) => dispatch(gameStarted(options)),
    playHole: (hole) => dispatch(holePlayed(hole)),
    undo: () => dispatch(moveUndone()),
    resign: (player) => dispatch(playerResigned(player)),
    retryBot: () => dispatch(requestBotMove()),
  };
}

// vs Bot: when it becomes the bot's turn (and the last move has finished animating), ask the bot.
export function useBotTurn() {
  const dispatch = useDispatch();
  const { mode, position, humanSide, animation, bot } = useSelector(selectGame);
  const botsTurn = mode === "bot" && !position.result && position.turn !== humanSide;

  useEffect(() => {
    if (botsTurn && !animation && bot.status === "idle") dispatch(requestBotMove());
  }, [dispatch, botsTurn, animation, bot.status, position.moveCount]);
}
