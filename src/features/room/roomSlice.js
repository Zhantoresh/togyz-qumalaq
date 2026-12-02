import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import * as rooms from "../../services/rooms.js";

// The online room this device is in. The room document itself arrives in real time
// (onSnapshot in hooks/useRoom.js → roomUpdated); the thunks below send the player's actions.

const errorKey = (err) => (err?.name === "RoomError" ? `errors.room.${err.key}` : err?.name === "ServiceUnavailableError" ? "errors.notConfigured" : "errors.room.network");
const fail = (err, rejectWithValue) => rejectWithValue(errorKey(err));

export const createRoom = createAsyncThunk("room/create", async ({ user, profile }, { rejectWithValue }) => {
  try {
    return await rooms.createRoom(user, profile);
  } catch (err) {
    return fail(err, rejectWithValue);
  }
});

export const joinRoom = createAsyncThunk("room/join", async ({ code, user, profile }, { rejectWithValue }) => {
  try {
    await rooms.joinRoom(code, user, profile);
    return rooms.normalizeCode(code);
  } catch (err) {
    return fail(err, rejectWithValue);
  }
});

export const sendMove = createAsyncThunk(
  "room/sendMove",
  async (hole, { getState, rejectWithValue }) => {
    const { code, uid } = getState().room;
    try {
      await rooms.sendMove(code, uid, hole);
      return hole;
    } catch (err) {
      return fail(err, rejectWithValue);
    }
  },
  { condition: (_hole, { getState }) => !getState().room.sending }, // one move at a time
);

const roomAction = (type, call) =>
  createAsyncThunk(`room/${type}`, async (_arg, { getState, rejectWithValue }) => {
    const { code, uid } = getState().room;
    try {
      await call(code, uid);
    } catch (err) {
      return fail(err, rejectWithValue);
    }
  });

export const resign = roomAction("resign", rooms.resign);
export const claimTimeout = roomAction("claimTimeout", rooms.claimTimeout);
export const requestRematch = roomAction("rematch", rooms.requestRematch);

const initialState = {
  code: null,
  uid: null,
  status: "idle", // "idle" | "connecting" | "waiting" | "playing" | "finished" | "error"
  error: null, // i18n key of a fatal error (room not found, full…)
  actionError: null, // i18n key of a failed move / resign / rematch
  room: null,
  mySide: null, // 0 | 1 in the current round
  sending: false, // a move is on its way; stays true until the room shows it (no double moves)
  sendingFor: 0, // number of moves when the move was sent
};

const roomSlice = createSlice({
  name: "room",
  initialState,
  reducers: {
    roomEntered: (_state, action) => ({ ...initialState, code: action.payload.code, uid: action.payload.uid, status: "connecting" }),
    roomUpdated: (state, action) => {
      const room = action.payload;
      state.room = room;
      state.status = room.status;
      state.error = null;
      const side = room.players.findIndex((player) => player?.uid === state.uid);
      state.mySide = side === -1 ? null : side;
      if (state.sending && room.moves.length !== state.sendingFor) state.sending = false;
    },
    roomFailed: (state, action) => {
      state.status = "error";
      state.error = action.payload;
    },
    actionErrorCleared: (state) => {
      state.actionError = null;
    },
    roomLeft: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(createRoom.pending, (state) => {
        state.status = "connecting";
        state.error = null;
      })
      .addCase(createRoom.rejected, (state, action) => {
        state.status = "error";
        state.error = action.payload;
      })
      .addCase(joinRoom.rejected, (state, action) => {
        state.status = "error";
        state.error = action.payload;
      })
      .addCase(sendMove.pending, (state) => {
        state.sending = true;
        state.sendingFor = state.room?.moves.length ?? 0;
        state.actionError = null;
      })
      .addCase(sendMove.fulfilled, (state) => {
        // usually the snapshot with the new move has already arrived (then sending is false already)
        if (state.room && state.room.moves.length !== state.sendingFor) state.sending = false;
      })
      .addCase(sendMove.rejected, (state, action) => {
        state.sending = false;
        state.actionError = action.payload ?? "errors.room.network";
      });
    for (const thunk of [resign, claimTimeout, requestRematch]) {
      builder.addCase(thunk.rejected, (state, action) => {
        state.actionError = action.payload ?? "errors.room.network";
      });
    }
  },
});

export const { roomEntered, roomUpdated, roomFailed, actionErrorCleared, roomLeft } = roomSlice.actions;
export default roomSlice.reducer;

export const selectRoom = (state) => state.room;
