import { doc, onSnapshot, runTransaction, serverTimestamp, updateDoc } from "firebase/firestore";
import { applyMove, createInitialState, getLegalMoves } from "../engine/togyz.js";
import { db, requireFirebase } from "./firebase.js";

// Online rooms: rooms/{code}
//   players     [p0, p1]  — { uid, name, photoURL, rating } ; players[0] moves first in this round
//   playerUids  [uid0, uid1] — for the security rules
//   status      "waiting" | "playing" | "finished"
//   moves       [hole, hole, …] — the whole game; the position is rebuilt from it with the engine
//   result      null | { winner: 0 | 1 | null, reason }
//   round       1, 2, … (each rematch; sides swap)
//   rematch     [bool, bool]
//   turnStartedAt, presence { uid: time }, createdAt, updatedAt

export const TURN_LIMIT_MS = 90_000;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I
const CODE_LENGTH = 5;

export class RoomError extends Error {
  constructor(key) {
    super(key);
    this.name = "RoomError";
    this.key = key; // i18n key in "errors.room.*"
  }
}

const toMillis = (value) => (value?.toMillis ? value.toMillis() : value ?? null);

function toRoom(snapshot) {
  const data = snapshot.data();
  const presence = {};
  for (const [uid, time] of Object.entries(data.presence ?? {})) presence[uid] = toMillis(time);
  return {
    code: snapshot.id,
    status: data.status,
    players: data.players,
    playerUids: data.playerUids,
    moves: data.moves ?? [],
    result: data.result ?? null,
    round: data.round ?? 1,
    rematch: data.rematch ?? [false, false],
    turnStartedAt: toMillis(data.turnStartedAt),
    presence,
  };
}

export const normalizeCode = (code) => String(code ?? "").trim().toUpperCase().slice(0, CODE_LENGTH);

function randomCode() {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i += 1) code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return code;
}

const playerEntry = (user, profile) => ({
  uid: user.uid,
  name: profile?.nickname ?? user.displayName,
  photoURL: profile?.photoURL ?? user.photoURL ?? null,
  rating: profile?.rating ?? 1200,
});

// Replays the moves with the engine: the position is never stored, so it cannot get out of sync.
export function positionFromMoves(moves) {
  let state = createInitialState();
  for (const hole of moves) state = applyMove(state, hole).state;
  return state;
}

export async function createRoom(user, profile) {
  requireFirebase();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = randomCode();
    const ref = doc(db, "rooms", code);
    const created = await runTransaction(db, async (tx) => {
      if ((await tx.get(ref)).exists()) return false; // code taken: try another one
      tx.set(ref, {
        status: "waiting",
        players: [playerEntry(user, profile), null],
        playerUids: [user.uid],
        moves: [],
        result: null,
        round: 1,
        rematch: [false, false],
        turnStartedAt: null,
        presence: { [user.uid]: serverTimestamp() },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return true;
    });
    if (created) return code;
  }
  throw new RoomError("createFailed");
}

// Joins as the second player, or simply returns if the user is already in the room.
export async function joinRoom(code, user, profile) {
  requireFirebase();
  const ref = doc(db, "rooms", normalizeCode(code));
  return runTransaction(db, async (tx) => {
    const snapshot = await tx.get(ref);
    if (!snapshot.exists()) throw new RoomError("notFound");
    const room = toRoom(snapshot);
    if (room.playerUids.includes(user.uid)) return room;
    if (room.status !== "waiting" || room.playerUids.length >= 2) throw new RoomError("full");
    tx.update(ref, {
      players: [room.players[0], playerEntry(user, profile)],
      playerUids: [room.playerUids[0], user.uid],
      status: "playing",
      turnStartedAt: serverTimestamp(),
      [`presence.${user.uid}`]: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return room;
  });
}

export function subscribeToRoom(code, onRoom, onError) {
  requireFirebase();
  return onSnapshot(
    doc(db, "rooms", normalizeCode(code)),
    (snapshot) => (snapshot.exists() ? onRoom(toRoom(snapshot)) : onError(new RoomError("notFound"))),
    onError,
  );
}

// Plays a move. The transaction re-reads the room, so two quick clicks or a stale screen
// can never add a move out of turn.
export async function sendMove(code, uid, hole) {
  requireFirebase();
  const ref = doc(db, "rooms", code);
  await runTransaction(db, async (tx) => {
    const snapshot = await tx.get(ref);
    if (!snapshot.exists()) throw new RoomError("notFound");
    const room = toRoom(snapshot);
    if (room.status !== "playing") throw new RoomError("notPlaying");
    const position = positionFromMoves(room.moves);
    if (room.players[position.turn]?.uid !== uid) throw new RoomError("notYourTurn");
    if (!getLegalMoves(position).includes(hole)) throw new RoomError("illegalMove");
    const { state } = applyMove(position, hole);
    tx.update(ref, {
      moves: [...room.moves, hole],
      status: state.result ? "finished" : "playing",
      result: state.result,
      turnStartedAt: serverTimestamp(),
      [`presence.${uid}`]: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
}

async function finish(code, uid, makeResult) {
  requireFirebase();
  const ref = doc(db, "rooms", code);
  await runTransaction(db, async (tx) => {
    const snapshot = await tx.get(ref);
    if (!snapshot.exists()) throw new RoomError("notFound");
    const room = toRoom(snapshot);
    if (room.status !== "playing") return;
    const mySide = room.players.findIndex((player) => player?.uid === uid);
    if (mySide === -1) throw new RoomError("notInRoom");
    const result = makeResult(room, mySide);
    if (!result) return;
    tx.update(ref, { status: "finished", result, updatedAt: serverTimestamp() });
  });
}

export const resign = (code, uid) => finish(code, uid, (_room, mySide) => ({ winner: 1 - mySide, reason: "resign" }));

// The opponent ran out of time on their turn: the waiting player can claim the win.
export const claimTimeout = (code, uid) =>
  finish(code, uid, (room, mySide) => {
    const turn = positionFromMoves(room.moves).turn;
    const overdue = room.turnStartedAt && Date.now() - room.turnStartedAt > TURN_LIMIT_MS;
    return turn !== mySide && overdue ? { winner: mySide, reason: "timeout" } : null;
  });

// Both players ask for a rematch → a new round starts with the sides swapped.
export async function requestRematch(code, uid) {
  requireFirebase();
  const ref = doc(db, "rooms", code);
  await runTransaction(db, async (tx) => {
    const snapshot = await tx.get(ref);
    if (!snapshot.exists()) throw new RoomError("notFound");
    const room = toRoom(snapshot);
    if (room.status !== "finished") return;
    const mySide = room.players.findIndex((player) => player?.uid === uid);
    if (mySide === -1) throw new RoomError("notInRoom");
    const rematch = [...room.rematch];
    rematch[mySide] = true;
    if (rematch[0] && rematch[1]) {
      tx.update(ref, {
        players: [room.players[1], room.players[0]],
        playerUids: [room.playerUids[1], room.playerUids[0]],
        moves: [],
        result: null,
        status: "playing",
        round: room.round + 1,
        rematch: [false, false],
        turnStartedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      tx.update(ref, { rematch, updatedAt: serverTimestamp() });
    }
  });
}

// "I am still here" — the opponent sees an online dot while these keep coming.
export async function sendHeartbeat(code, uid) {
  requireFirebase();
  await updateDoc(doc(db, "rooms", code), { [`presence.${uid}`]: serverTimestamp() });
}
