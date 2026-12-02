import { createSelector } from "@reduxjs/toolkit";
import { WIN_SCORE, getLegalMoves } from "../../engine/togyz.js";

export const selectGame = (state) => state.game;
export const selectPosition = (state) => state.game.position;
export const selectMoves = (state) => state.game.moves;
export const selectAnimation = (state) => state.game.animation;
export const selectBotStatus = (state) => state.game.bot;

// MEMOIZED: holes (1..9) the player to move can play — recalculated only when the position changes.
export const selectLegalMoves = createSelector([selectPosition], (position) => getLegalMoves(position));

// MEMOIZED: score and progress to 82 for both players.
export const selectScore = createSelector([selectPosition], (position) =>
  position.qazans.map((stones) => ({ stones, progress: Math.min(1, stones / (WIN_SCORE + 1)) })),
);

// MEMOIZED: is the game over, who won and why.
export const selectGameOver = createSelector([selectPosition], (position) =>
  position.result
    ? { over: true, winner: position.result.winner, reason: position.result.reason }
    : { over: false, winner: undefined, reason: null },
);

// MEMOIZED: the last move (for the marker on the board and the move list).
export const selectLastMove = createSelector([selectMoves], (moves) => moves.at(-1) ?? null);

// MEMOIZED: moves grouped by pairs for the history list: [{ number, first, second }]
export const selectMovePairs = createSelector([selectMoves], (moves) => {
  const pairs = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({ number: i / 2 + 1, first: moves[i], second: moves[i + 1] ?? null });
  }
  return pairs;
});

// Can the person press a hole right now?
export const selectCanPlay = createSelector(
  [selectGame, (state) => state.room],
  (game, room) => {
    if (game.animation || game.position.result) return false;
    if (game.mode === "local") return true;
    if (game.mode === "bot") return game.position.turn === game.humanSide && game.bot.status !== "thinking";
    if (game.mode === "online") {
      return room.status === "playing" && room.mySide === game.position.turn && room.sending === false;
    }
    return false;
  },
);
