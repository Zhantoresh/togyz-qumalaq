// Togyz Qumalaq game engine — pure functions, no React, no side effects.
//
// Board: 18 holes (otau) in one array, sown counter-clockwise by increasing index.
//   pits[0..8]   — player 0, holes 1..9
//   pits[9..17]  — player 1, holes 1..9
// After index 17 comes index 0 again, so sowing always runs along your own row
// and then along the opponent's row.
//
// tuzdyk[p] = index of the opponent's hole that player p owns, or -1.
// Stones that land in a tuzdyk go straight to its owner's qazan (store).

export const HOLES = 9;
export const PITS = HOLES * 2;
export const STONES_PER_HOLE = 9;
export const TOTAL_STONES = PITS * STONES_PER_HOLE; // 162
export const WIN_SCORE = TOTAL_STONES / 2; // more than 81 wins

export const sideOf = (pit) => (pit < HOLES ? 0 : 1);
export const holeNumber = (pit) => (pit % HOLES) + 1; // 1..9
export const pitIndex = (player, hole) => player * HOLES + (hole - 1); // hole: 1..9

export function createInitialState() {
  return {
    pits: Array(PITS).fill(STONES_PER_HOLE),
    qazans: [0, 0],
    tuzdyk: [-1, -1],
    turn: 0,
    moveCount: 0,
    result: null, // null | { winner: 0 | 1 | null, reason: "score" | "no-moves" | "resign" | "timeout" }
  };
}

// A state built from a partial description (used by tests and the rules tutorial).
export function createState({ pits, qazans = [0, 0], tuzdyk = [-1, -1], turn = 0, moveCount = 0 } = {}) {
  return {
    pits: pits ? [...pits] : Array(PITS).fill(STONES_PER_HOLE),
    qazans: [...qazans],
    tuzdyk: [...tuzdyk],
    turn,
    moveCount,
    result: null,
  };
}

// Hole numbers (1..9) the player to move can play.
export function getLegalMoves(state) {
  if (state.result) return [];
  const moves = [];
  for (let hole = 1; hole <= HOLES; hole += 1) {
    if (state.pits[pitIndex(state.turn, hole)] > 0) moves.push(hole);
  }
  return moves;
}

function tuzdykOwner(state, pit) {
  if (state.tuzdyk[0] === pit) return 0;
  if (state.tuzdyk[1] === pit) return 1;
  return -1;
}

function canMakeTuzdyk(state, player, pit) {
  if (sideOf(pit) === player) return false; // only on the opponent's side
  if (holeNumber(pit) === HOLES) return false; // never the 9th hole
  if (state.tuzdyk[player] !== -1) return false; // one tuzdyk per game
  const opponentTuzdyk = state.tuzdyk[1 - player];
  if (opponentTuzdyk !== -1 && holeNumber(opponentTuzdyk) === holeNumber(pit)) return false; // not the same number
  return true;
}

// Scores the game if it is over. Mutates `next` (a fresh copy made by applyMove) and `events`.
function finishIfOver(next, events) {
  if (next.qazans[0] > WIN_SCORE || next.qazans[1] > WIN_SCORE) {
    next.result = { winner: next.qazans[0] > WIN_SCORE ? 0 : 1, reason: "score" };
    return;
  }
  if (next.qazans[0] === WIN_SCORE && next.qazans[1] === WIN_SCORE) {
    next.result = { winner: null, reason: "score" };
    return;
  }
  // The player to move has no stones: the other player takes what is left on their own side.
  const mover = next.turn;
  const hasMove = next.pits.some((count, pit) => sideOf(pit) === mover && count > 0);
  if (!hasMove) {
    const other = 1 - mover;
    let gathered = 0;
    for (let pit = 0; pit < PITS; pit += 1) {
      if (sideOf(pit) === other && next.pits[pit] > 0) {
        gathered += next.pits[pit];
        next.pits[pit] = 0;
      }
    }
    next.qazans[other] += gathered;
    if (gathered > 0) events.push({ type: "gather", player: other, count: gathered });
    const [a, b] = next.qazans;
    next.result = { winner: a === b ? null : a > b ? 0 : 1, reason: "no-moves" };
  }
}

// Plays hole (1..9) for the player to move.
// Returns { state, events, move } — the state is a new object, the input is not changed.
// events describe the move step by step, for the sowing animation:
//   { type: "pick", pit, count }          stones taken from a hole
//   { type: "drop", pit }                 one stone into a hole
//   { type: "drop-qazan", pit, player }   one stone into a tuzdyk → straight to its owner's qazan
//   { type: "capture", pit, player, count }
//   { type: "tuzdyk", pit, player, count }
//   { type: "gather", player, count }     end of game: remaining stones to a qazan
export function applyMove(state, hole) {
  if (state.result) throw new Error("The game is over");
  const player = state.turn;
  const from = pitIndex(player, hole);
  const count = state.pits[from];
  if (!Number.isInteger(hole) || hole < 1 || hole > HOLES || count === 0) {
    throw new Error(`Illegal move: hole ${hole}`);
  }

  const next = {
    pits: [...state.pits],
    qazans: [...state.qazans],
    tuzdyk: [...state.tuzdyk],
    turn: player,
    moveCount: state.moveCount + 1,
    result: null,
  };
  const events = [{ type: "pick", pit: from, count }];
  next.pits[from] = 0;

  // one stone moves to the next hole; otherwise the first stone goes back into the same hole
  let pit = count === 1 ? (from + 1) % PITS : from;
  for (let left = count; left > 0; left -= 1) {
    const owner = tuzdykOwner(next, pit);
    if (owner !== -1) {
      next.qazans[owner] += 1;
      events.push({ type: "drop-qazan", pit, player: owner });
    } else {
      next.pits[pit] += 1;
      events.push({ type: "drop", pit });
    }
    if (left > 1) pit = (pit + 1) % PITS;
  }
  const last = pit;

  let captured = 0;
  let madeTuzdyk = false;
  if (sideOf(last) !== player && tuzdykOwner(next, last) === -1) {
    const inHole = next.pits[last];
    if (inHole % 2 === 0) {
      captured = inHole;
      next.qazans[player] += inHole;
      next.pits[last] = 0;
      events.push({ type: "capture", pit: last, player, count: inHole });
    } else if (inHole === 3 && canMakeTuzdyk(next, player, last)) {
      madeTuzdyk = true;
      next.tuzdyk[player] = last;
      next.qazans[player] += 3;
      next.pits[last] = 0;
      events.push({ type: "tuzdyk", pit: last, player, count: 3 });
    }
  }

  next.turn = 1 - player;
  finishIfOver(next, events);

  const move = {
    player,
    hole,
    landing: holeNumber(last),
    landingPit: last, // index 0..17 — the landing hole can be on either side
    captured,
    tuzdyk: madeTuzdyk,
    notation: formatMove(hole, holeNumber(last), madeTuzdyk),
  };
  return { state: next, events, move };
}

// Notation used in Togyz Qumalaq records: the hole played, then the hole where the last
// stone landed; "x" marks a new tuzdyk. Example: "73", "92x".
export function formatMove(hole, landing, tuzdyk = false) {
  return `${hole}${landing}${tuzdyk ? "x" : ""}`;
}

export const isGameOver = (state) => state.result !== null;

// 0 | 1 = winner, null = draw, undefined = game not finished.
export const getWinner = (state) => (state.result ? state.result.winner : undefined);

// A player resigns or runs out of time: the opponent wins.
export function endByForfeit(state, loser, reason = "resign") {
  return { ...state, result: { winner: 1 - loser, reason } };
}

// Total of stones on the board + in both qazans (always 162 — used by tests).
export const totalStones = (state) =>
  state.pits.reduce((sum, count) => sum + count, 0) + state.qazans[0] + state.qazans[1];
