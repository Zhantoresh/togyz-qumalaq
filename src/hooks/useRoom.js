import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { gameCleared, gameRestored, onlineSynced } from "../features/game/gameSlice.js";
import { loadSavedGame } from "../store/persist.js";
import {
  actionErrorCleared,
  claimTimeout,
  requestRematch,
  resign,
  roomEntered,
  roomFailed,
  roomLeft,
  roomUpdated,
  selectRoom,
  sendMove,
} from "../features/room/roomSlice.js";
import { TURN_LIMIT_MS, sendHeartbeat, subscribeToRoom } from "../services/rooms.js";

const HEARTBEAT_MS = 20_000;
export const PRESENCE_TIMEOUT_MS = 50_000;

// Connects the page to an online room:
//   - real-time subscription (onSnapshot) → room slice + the local copy of the game
//   - a heartbeat so the opponent sees we are online
//   - actions: move, resign, claim timeout, rematch
// The subscription and the timer are cleaned up when the page closes or the code changes.
export function useRoom(code, user) {
  const dispatch = useDispatch();
  const room = useSelector(selectRoom);
  const uid = user?.uid;

  useEffect(() => {
    if (!code || !uid) return undefined;
    dispatch(roomEntered({ code, uid }));
    let unsubscribe = () => {};
    try {
      unsubscribe = subscribeToRoom(
        code,
        (data) => {
          dispatch(roomUpdated(data));
          dispatch(onlineSynced({ gameId: `${data.code}-${data.round}`, moves: data.moves, result: data.result }));
        },
        (err) => dispatch(roomFailed(err?.name === "RoomError" ? `errors.room.${err.key}` : "errors.room.network")),
      );
    } catch {
      dispatch(roomFailed("errors.notConfigured"));
    }
    return () => {
      unsubscribe();
      dispatch(roomLeft());
      // back from the room: bring back the saved offline game (vs Bot / Pass & Play), if any
      const saved = loadSavedGame();
      dispatch(saved ? gameRestored(saved) : gameCleared());
    };
  }, [dispatch, code, uid]);

  const inRoom = room.mySide !== null;
  useEffect(() => {
    if (!code || !uid || !inRoom) return undefined;
    const beat = () => sendHeartbeat(code, uid).catch(() => {});
    beat();
    const timer = setInterval(beat, HEARTBEAT_MS);
    return () => clearInterval(timer);
  }, [code, uid, inRoom]);

  return {
    ...room,
    turnLimitMs: TURN_LIMIT_MS,
    move: (hole) => dispatch(sendMove(hole)),
    resign: () => dispatch(resign()),
    claimTimeout: () => dispatch(claimTimeout()),
    rematch: () => dispatch(requestRematch()),
    clearError: () => dispatch(actionErrorCleared()),
  };
}
