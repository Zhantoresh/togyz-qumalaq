import { HOLES, WIN_SCORE, applyMove, getLegalMoves, holeNumber } from "./togyz.js";

// Bot levels:
//   easy   — any legal move
//   medium — the move that wins the most stones right now (ties broken at random)
//   hard   — minimax with alpha-beta pruning (negamax form), iterative deepening up to a time limit

export const BOT_LEVELS = ["easy", "medium", "hard"];

const WIN_VALUE = 10_000;

function pickRandom(items, random) {
  return items[Math.floor(random() * items.length)];
}

// Score of a position for the player to move (higher = better for them).
export function evaluate(state) {
  const me = state.turn;
  const opp = 1 - me;
  if (state.result) {
    if (state.result.winner === null) return 0;
    return state.result.winner === me ? WIN_VALUE : -WIN_VALUE;
  }
  let score = (state.qazans[me] - state.qazans[opp]) * 10;

  // A tuzdyk earns stones for the rest of the game; holes further from 9 are fed more often.
  const tuzdykValue = (pit) => (pit === -1 ? 0 : 60 + (HOLES - holeNumber(pit)) * 4);
  score += tuzdykValue(state.tuzdyk[me]) - tuzdykValue(state.tuzdyk[opp]);

  // Mobility: having more playable holes means more choices and fewer forced moves.
  let myMoves = 0;
  let oppMoves = 0;
  for (let i = 0; i < HOLES; i += 1) {
    if (state.pits[me * HOLES + i] > 0) myMoves += 1;
    if (state.pits[opp * HOLES + i] > 0) oppMoves += 1;
  }
  score += (myMoves - oppMoves) * 3;

  // Getting close to 82 is worth extra.
  if (state.qazans[me] > WIN_SCORE - 10) score += 15;
  if (state.qazans[opp] > WIN_SCORE - 10) score -= 15;
  return score;
}

function orderMoves(state, moves) {
  // try the moves that win stones at once first: alpha-beta cuts much more
  return moves
    .map((hole) => {
      const { state: next } = applyMove(state, hole);
      return { hole, gain: next.qazans[state.turn] - state.qazans[state.turn] };
    })
    .sort((a, b) => b.gain - a.gain)
    .map((item) => item.hole);
}

class TimeUp extends Error {}

function negamax(state, depth, alpha, beta, deadline, counter) {
  counter.nodes += 1;
  if ((counter.nodes & 1023) === 0 && Date.now() > deadline) throw new TimeUp();
  if (depth === 0 || state.result) return evaluate(state);

  let best = -Infinity;
  for (const hole of orderMoves(state, getLegalMoves(state))) {
    const { state: next } = applyMove(state, hole);
    const value = -negamax(next, depth - 1, -beta, -alpha, deadline, counter);
    if (value > best) best = value;
    if (value > alpha) alpha = value;
    if (alpha >= beta) break; // the opponent will never allow this line
  }
  return best;
}

function searchRoot(state, depth, deadline, counter) {
  let bestHole = null;
  let bestValue = -Infinity;
  let alpha = -Infinity;
  for (const hole of orderMoves(state, getLegalMoves(state))) {
    const { state: next } = applyMove(state, hole);
    const value = -negamax(next, depth - 1, -Infinity, -alpha, deadline, counter);
    if (value > bestValue) {
      bestValue = value;
      bestHole = hole;
    }
    if (value > alpha) alpha = value;
  }
  return { hole: bestHole, value: bestValue };
}

// Returns { hole, depth, nodes } — hole is 1..9.
export function chooseMove(state, level = "medium", { timeLimitMs = 1200, maxDepth = 12, random = Math.random } = {}) {
  const moves = getLegalMoves(state);
  if (moves.length === 0) return { hole: null, depth: 0, nodes: 0 };
  if (moves.length === 1) return { hole: moves[0], depth: 0, nodes: 0 };

  if (level === "easy") return { hole: pickRandom(moves, random), depth: 0, nodes: 0 };

  if (level === "medium") {
    let bestGain = -1;
    let best = [];
    for (const hole of moves) {
      const { state: next } = applyMove(state, hole);
      const gain = next.qazans[state.turn] - state.qazans[state.turn] + (next.tuzdyk[state.turn] !== state.tuzdyk[state.turn] ? 6 : 0);
      if (gain > bestGain) {
        bestGain = gain;
        best = [hole];
      } else if (gain === bestGain) {
        best.push(hole);
      }
    }
    return { hole: pickRandom(best, random), depth: 1, nodes: moves.length };
  }

  // hard: iterative deepening — search depth 2, 4, 6… until time runs out, keep the last full result
  const deadline = Date.now() + timeLimitMs;
  const counter = { nodes: 0 };
  let result = { hole: orderMoves(state, moves)[0], depth: 0 };
  for (let depth = 2; depth <= maxDepth; depth += 1) {
    try {
      const found = searchRoot(state, depth, deadline, counter);
      result = { hole: found.hole, depth };
      if (Math.abs(found.value) >= WIN_VALUE) break; // a forced win or loss is already found
    } catch (err) {
      if (err instanceof TimeUp) break;
      throw err;
    }
  }
  return { ...result, nodes: counter.nodes };
}
