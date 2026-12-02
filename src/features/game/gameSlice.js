import { createAsyncThunk, createSlice, nanoid } from "@reduxjs/toolkit";
import { applyMove, createInitialState, endByForfeit, getLegalMoves } from "../../engine/togyz.js";
import { askBot } from "../../services/botClient.js";

// The game being played on this device: vs Bot, Pass & Play, or the local copy of an online game.
//   position  — engine state (pits, qazans, tuzdyk, turn, result)
//   history   — positions before each move (for Undo)
//   moves     — played moves with notation (history list)
//   animation — the last move as a list of sowing events; the board plays it, then dispatches animationFinished

function emptyGame(mode = null, options = {}) {
  return {
    id: nanoid(10),
    mode, // null | "bot" | "local" | "online"
    position: createInitialState(),
    history: [],
    moves: [],
    botLevel: options.botLevel ?? "medium",
    humanSide: options.humanSide ?? 0, // bot mode: which side the person plays
    names: options.names ?? null, // Pass & Play: the two names typed before the game
    bot: { status: "idle", error: null, requestId: null }, // "idle" | "thinking" | "failed"
    animation: null, // { id, from, events, player }
    startedAt: Date.now(),
    recorded: false, // result saved to stats / Firestore
    summary: { newAchievements: [], ratingChange: null }, // shown in the game-over dialog
  };
}

function play(state, hole, { animate = true } = {}) {
  const before = state.position;
  const { state: after, events, move } = applyMove(before, hole);
  state.history.push(before);
  state.moves.push(move);
  state.position = after;
  state.animation = animate
    ? {
        id: after.moveCount,
        from: { pits: before.pits, qazans: before.qazans, tuzdyk: before.tuzdyk },
        events,
        player: move.player,
      }
    : null;
}

const isBotTurn = (game) =>
  game.mode === "bot" && !game.position.result && game.position.turn !== game.humanSide;

// ---------- bot move (runs in a Web Worker) ----------
export const requestBotMove = createAsyncThunk(
  "game/botMove",
  async (_arg, { getState }) => {
    const { position, botLevel } = getState().game;
    const { hole, depth } = await askBot(position, botLevel);
    if (hole == null) throw new Error("The bot found no move");
    return { hole, depth, forMove: position.moveCount };
  },
  {
    // only when it is really the bot's turn and nothing else is going on
    condition: (_arg, { getState }) => {
      const game = getState().game;
      return isBotTurn(game) && game.bot.status !== "thinking" && !game.animation;
    },
  },
);

const gameSlice = createSlice({
  name: "game",
  initialState: emptyGame(),
  reducers: {
    gameStarted: {
      reducer: (_state, action) => emptyGame(action.payload.mode, action.payload),
      prepare: ({ mode, botLevel, humanSide, names }) => ({ payload: { mode, botLevel, humanSide, names } }),
    },
    // a person clicked a hole (bot mode: only on their turn; online moves go through the room thunks)
    holePlayed: (state, action) => {
      const hole = action.payload;
      if (state.animation || state.position.result) return;
      if (state.mode === "bot" && state.position.turn !== state.humanSide) return;
      if (state.mode !== "bot" && state.mode !== "local") return;
      if (!getLegalMoves(state.position).includes(hole)) return;
      play(state, hole);
    },
    animationFinished: (state, action) => {
      if (state.animation?.id === action.payload) state.animation = null;
    },
    moveUndone: (state) => {
      if (state.mode !== "bot" && state.mode !== "local") return;
      if (state.bot.status === "thinking" || state.history.length === 0) return;
      // vs Bot: go back to the person's last turn (their move and the bot's answer)
      let steps = 1;
      if (state.mode === "bot") {
        const last = state.moves.at(-1);
        steps = last.player === state.humanSide ? 1 : Math.min(2, state.history.length);
        if (state.history.length - steps < 0) return;
      }
      for (let i = 0; i < steps; i += 1) {
        state.position = state.history.pop();
        state.moves.pop();
      }
      state.animation = null; // "recorded" stays: an undone and replayed ending is not counted twice
      state.bot = { status: "idle", error: null, requestId: null };
    },
    playerResigned: (state, action) => {
      if (state.position.result) return;
      state.position = endByForfeit(state.position, action.payload, "resign");
      state.animation = null;
    },
    // online: the room document changed — bring the local copy up to date with the server
    onlineSynced: (state, action) => {
      const { gameId, moves, result } = action.payload;
      if (state.mode !== "online" || state.id !== gameId) {
        Object.assign(state, emptyGame("online"), { id: gameId });
      }
      if (moves.length < state.moves.length) {
        Object.assign(state, emptyGame("online"), { id: gameId }); // a rematch started over
      }
      const missing = moves.slice(state.moves.length);
      missing.forEach((hole, index) => {
        if (state.position.result) return;
        play(state, hole, { animate: index === missing.length - 1 && missing.length <= 2 });
      });
      if (result && !state.position.result) {
        // resign or timeout: decided by a player, not by the board
        state.position = { ...state.position, result };
      }
    },
    resultRecorded: (state, action) => {
      state.recorded = true;
      state.summary.newAchievements = action.payload?.newAchievements ?? [];
    },
    // online: the rating change arrives after the result is saved in Firestore
    ratingChanged: (state, action) => {
      if (state.id === action.payload.gameId) state.summary.ratingChange = action.payload.change;
    },
    gameCleared: () => emptyGame(),
    // restore a saved unfinished game (localStorage)
    gameRestored: (_state, action) => ({ ...emptyGame(), ...action.payload, animation: null, bot: emptyGame().bot }),
  },
  extraReducers: (builder) => {
    builder
      .addCase(requestBotMove.pending, (state, action) => {
        state.bot = { status: "thinking", error: null, requestId: action.meta.requestId };
      })
      .addCase(requestBotMove.fulfilled, (state, action) => {
        if (state.bot.requestId !== action.meta.requestId) return; // new game or undo meanwhile
        state.bot = { status: "idle", error: null, requestId: null };
        // the position changed while the bot was thinking: its answer is for an old position
        if (action.payload.forMove !== state.position.moveCount || !isBotTurn(state)) return;
        play(state, action.payload.hole);
      })
      .addCase(requestBotMove.rejected, (state, action) => {
        if (state.bot.requestId !== action.meta.requestId) return;
        state.bot = { status: "failed", error: action.error.message, requestId: null };
      });
  },
});

export const {
  gameStarted,
  holePlayed,
  animationFinished,
  moveUndone,
  playerResigned,
  onlineSynced,
  resultRecorded,
  ratingChanged,
  gameCleared,
  gameRestored,
} = gameSlice.actions;
export default gameSlice.reducer;
