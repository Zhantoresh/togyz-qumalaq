import { describe, expect, it } from "vitest";
import { chooseMove } from "./ai.js";
import {
  TOTAL_STONES,
  applyMove,
  createInitialState,
  createState,
  getLegalMoves,
  getWinner,
  isGameOver,
  pitIndex,
  totalStones,
} from "./togyz.js";

const empty = () => Array(18).fill(0);

describe("start position", () => {
  it("has 9 stones in each of 18 holes and empty qazans", () => {
    const state = createInitialState();
    expect(state.pits).toHaveLength(18);
    expect(state.pits.every((count) => count === 9)).toBe(true);
    expect(state.qazans).toEqual([0, 0]);
    expect(totalStones(state)).toBe(TOTAL_STONES);
    expect(getLegalMoves(state)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
});

describe("sowing", () => {
  it("puts the first stone back into the hole it was taken from", () => {
    // first move from hole 1: 9 stones → holes 1..9 of player 0 get one each
    const { state, events } = applyMove(createInitialState(), 1);
    expect(state.pits.slice(0, 9)).toEqual([1, 10, 10, 10, 10, 10, 10, 10, 10]);
    expect(events[0]).toEqual({ type: "pick", pit: 0, count: 9 });
    expect(events[1]).toEqual({ type: "drop", pit: 0 });
    expect(state.turn).toBe(1);
  });

  it("continues on the opponent's side and captures an even count", () => {
    // hole 9 (9 stones): 1 back into hole 9, 8 into opponent holes 1..8 → last lands on opponent hole 8 (10 = even)
    const { state, move } = applyMove(createInitialState(), 9);
    expect(state.pits[pitIndex(1, 8)]).toBe(0);
    expect(state.qazans[0]).toBe(10);
    expect(move.captured).toBe(10);
    expect(move.landing).toBe(8);
    expect(move.notation).toBe("98");
  });

  it("moves a single stone to the next hole and empties the origin", () => {
    const pits = empty();
    pits[pitIndex(0, 4)] = 1;
    pits[pitIndex(1, 1)] = 5;
    const { state } = applyMove(createState({ pits }), 4);
    expect(state.pits[pitIndex(0, 4)]).toBe(0);
    expect(state.pits[pitIndex(0, 5)]).toBe(1);
  });

  it("wraps around from player 1 hole 9 to player 0 hole 1", () => {
    const pits = empty();
    pits[pitIndex(1, 9)] = 3;
    pits[pitIndex(0, 5)] = 1;
    const { state } = applyMove(createState({ pits, turn: 1 }), 9);
    // 1 back into own hole 9, then player 0 holes 1 and 2 → last = 1 stone (odd) → no capture
    expect(state.pits[pitIndex(1, 9)]).toBe(1);
    expect(state.pits[pitIndex(0, 1)]).toBe(1);
    expect(state.pits[pitIndex(0, 2)]).toBe(1);
    expect(state.qazans[1]).toBe(0);
  });

  it("does not capture an odd count", () => {
    const pits = empty();
    pits[pitIndex(0, 9)] = 2; // 1 back, 1 into opponent hole 1 (has 4 → 5, odd)
    pits[pitIndex(1, 1)] = 4;
    const { state } = applyMove(createState({ pits }), 9);
    expect(state.pits[pitIndex(1, 1)]).toBe(5);
    expect(state.qazans[0]).toBe(0);
  });

  it("never captures on the mover's own side", () => {
    const pits = empty();
    pits[pitIndex(0, 1)] = 2; // 1 back into hole 1, 1 into own hole 2 (1 → 2, even) — own side
    pits[pitIndex(0, 2)] = 1;
    pits[pitIndex(1, 3)] = 1;
    const { state } = applyMove(createState({ pits }), 1);
    expect(state.pits[pitIndex(0, 2)]).toBe(2);
    expect(state.qazans[0]).toBe(0);
  });

  it("keeps the total of 162 stones through a random game", () => {
    let state = createInitialState();
    let seed = 7;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    while (!isGameOver(state)) {
      const moves = getLegalMoves(state);
      ({ state } = applyMove(state, moves[Math.floor(random() * moves.length)]));
      expect(totalStones(state)).toBe(TOTAL_STONES);
    }
  });

  it("rejects an empty hole", () => {
    const pits = empty();
    pits[pitIndex(0, 2)] = 3;
    expect(() => applyMove(createState({ pits }), 1)).toThrow(/Illegal move/);
  });
});

describe("tuzdyk", () => {
  // player 0 plays hole 9 with 3 stones: 1 back, 1 → opp hole 1, 1 → opp hole 2 (has 2 → 3) = tuzdyk
  const setup = (overrides = {}) => {
    const pits = empty();
    pits[pitIndex(0, 9)] = 3;
    pits[pitIndex(1, 2)] = 2;
    pits[pitIndex(1, 5)] = 4;
    return createState({ pits, ...overrides });
  };

  it("is created when the last stone makes exactly 3 in an opponent hole", () => {
    const { state, move, events } = applyMove(setup(), 9);
    expect(state.tuzdyk[0]).toBe(pitIndex(1, 2));
    expect(state.qazans[0]).toBe(3);
    expect(state.pits[pitIndex(1, 2)]).toBe(0);
    expect(move.notation).toBe("92x");
    expect(events.at(-1)).toMatchObject({ type: "tuzdyk", player: 0, count: 3 });
  });

  it("sends later stones that land in it to the owner's qazan", () => {
    const pits = empty();
    pits[pitIndex(1, 1)] = 3; // player 1 sows: 1 back into own hole 1, then own holes 2 and 3
    pits[pitIndex(0, 4)] = 1;
    const state = createState({ pits, turn: 1, tuzdyk: [pitIndex(1, 2), -1] });
    const { state: next, events } = applyMove(state, 1);
    expect(next.pits[pitIndex(1, 2)]).toBe(0);
    expect(next.qazans[0]).toBe(1);
    expect(events).toContainEqual({ type: "drop-qazan", pit: pitIndex(1, 2), player: 0 });
  });

  it("cannot be made in the opponent's 9th hole", () => {
    const p = empty();
    p[pitIndex(0, 9)] = 10; // 1 back, opp holes 1..9 → last on opp hole 9
    p[pitIndex(1, 9)] = 2; // 2 → 3
    const { state } = applyMove(createState({ pits: p }), 9);
    expect(state.tuzdyk[0]).toBe(-1);
    expect(state.pits[pitIndex(1, 9)]).toBe(3);
  });

  it("is only one per player per game", () => {
    const { state } = applyMove(setup({ tuzdyk: [pitIndex(1, 6), -1] }), 9);
    expect(state.tuzdyk[0]).toBe(pitIndex(1, 6));
    expect(state.pits[pitIndex(1, 2)]).toBe(3);
  });

  it("cannot have the same number as the opponent's tuzdyk", () => {
    const { state } = applyMove(setup({ tuzdyk: [-1, pitIndex(0, 2)] }), 9);
    expect(state.tuzdyk[0]).toBe(-1);
    expect(state.pits[pitIndex(1, 2)]).toBe(3);
  });

  it("can be made when the opponent's tuzdyk has another number", () => {
    const { state } = applyMove(setup({ tuzdyk: [-1, pitIndex(0, 4)] }), 9);
    expect(state.tuzdyk[0]).toBe(pitIndex(1, 2));
  });
});

describe("end of game", () => {
  it("is won with more than 81 stones", () => {
    const pits = empty();
    pits[pitIndex(0, 9)] = 2; // 1 back, 1 into opp hole 1 (1 → 2, even) → +2
    pits[pitIndex(1, 1)] = 1;
    pits[pitIndex(1, 4)] = 5;
    const { state } = applyMove(createState({ pits, qazans: [80, 70] }), 9);
    expect(state.qazans[0]).toBe(82);
    expect(isGameOver(state)).toBe(true);
    expect(getWinner(state)).toBe(0);
  });

  it("is a draw at 81 : 81", () => {
    const pits = empty();
    pits[pitIndex(0, 9)] = 2;
    pits[pitIndex(1, 1)] = 1;
    const { state } = applyMove(createState({ pits, qazans: [79, 81] }), 9);
    expect(state.qazans).toEqual([81, 81]);
    expect(getWinner(state)).toBe(null);
  });

  it("gives the remaining stones to the other player when the mover has no stones", () => {
    const pits = empty();
    pits[pitIndex(0, 1)] = 1; // player 0 moves the last stone of the opponent's turn… player 1 then has nothing
    pits[pitIndex(0, 7)] = 6;
    const state = createState({ pits, qazans: [70, 79] });
    const { state: next, events } = applyMove(state, 1); // player 0 moves, player 1 has no stones
    expect(isGameOver(next)).toBe(true);
    expect(next.qazans[0]).toBe(77); // 70 + all 7 stones on player 0's side
    expect(next.result.reason).toBe("no-moves");
    expect(getWinner(next)).toBe(1);
    expect(events.at(-1)).toEqual({ type: "gather", player: 0, count: 7 });
  });
});

describe("bot", () => {
  it("always returns a legal move at every level", () => {
    const state = createInitialState();
    for (const level of ["easy", "medium", "hard"]) {
      const { hole } = chooseMove(state, level, { timeLimitMs: 200 });
      expect(getLegalMoves(state)).toContain(hole);
    }
  });

  it("medium takes the biggest capture", () => {
    // from the start every hole except 1 captures 10 (the last stone makes 10 in an opponent hole);
    // hole 1 captures nothing, so medium must never play it
    for (let i = 0; i < 20; i += 1) {
      const { hole } = chooseMove(createInitialState(), "medium");
      expect(hole).not.toBe(1);
      expect(applyMove(createInitialState(), hole).move.captured).toBe(10);
    }
  });

  it("hard finds a winning capture", () => {
    const pits = empty();
    pits[pitIndex(0, 9)] = 2; // wins at once (80 + 2)
    pits[pitIndex(1, 1)] = 1;
    pits[pitIndex(0, 3)] = 1;
    pits[pitIndex(1, 6)] = 7;
    const { hole } = chooseMove(createState({ pits, qazans: [80, 74] }), "hard", { timeLimitMs: 500 });
    expect(hole).toBe(9);
  });
});
