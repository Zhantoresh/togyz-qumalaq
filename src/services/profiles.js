import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db, requireFirebase } from "./firebase.js";
import { START_RATING, nextRating } from "./elo.js";

// Firestore layout
//   users/{uid}                 public profile: nickname, photo, rating, wins/losses/draws, achievements
//   users/{uid}/games/{gameId}  the player's own game history (only they can read it)

const toMillis = (value) => (value?.toMillis ? value.toMillis() : value ?? null);

function toProfile(snapshot) {
  const data = snapshot.data();
  return {
    uid: snapshot.id,
    nickname: data.nickname,
    photoURL: data.photoURL ?? null,
    rating: data.rating ?? START_RATING,
    wins: data.wins ?? 0,
    losses: data.losses ?? 0,
    draws: data.draws ?? 0,
    games: data.games ?? 0,
    achievements: data.achievements ?? [],
    createdAt: toMillis(data.createdAt),
  };
}

// First login: create the profile with the start rating. Later logins: nothing to do.
export async function ensureProfile(user) {
  requireFirebase();
  const ref = doc(db, "users", user.uid);
  const snapshot = await getDoc(ref);
  if (snapshot.exists()) return toProfile(snapshot);
  const profile = {
    nickname: user.displayName.slice(0, 24),
    photoURL: user.photoURL ?? null,
    rating: START_RATING,
    wins: 0,
    losses: 0,
    draws: 0,
    games: 0,
    achievements: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(ref, profile);
  return { uid: user.uid, ...profile, createdAt: Date.now() };
}

export async function getProfile(uid) {
  requireFirebase();
  const snapshot = await getDoc(doc(db, "users", uid));
  return snapshot.exists() ? toProfile(snapshot) : null;
}

export async function updateNickname(uid, nickname) {
  requireFirebase();
  const clean = nickname.trim().slice(0, 24);
  if (clean.length < 2) throw new Error("Nickname is too short");
  await updateDoc(doc(db, "users", uid), { nickname: clean, updatedAt: serverTimestamp() });
  return clean;
}

export async function addAchievements(uid, ids) {
  requireFirebase();
  if (ids.length === 0) return;
  await updateDoc(doc(db, "users", uid), { achievements: arrayUnion(...ids), updatedAt: serverTimestamp() });
}

// Top players by rating. Players who have not finished a game yet are skipped.
export async function getLeaderboard(size = 25) {
  requireFirebase();
  const snapshot = await getDocs(query(collection(db, "users"), orderBy("rating", "desc"), limit(size * 2)));
  return snapshot.docs
    .map(toProfile)
    .filter((profile) => profile.games > 0)
    .slice(0, size);
}

export async function getGameHistory(uid, size = 20) {
  requireFirebase();
  const snapshot = await getDocs(
    query(collection(db, "users", uid, "games"), orderBy("finishedAt", "desc"), limit(size)),
  );
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data(), finishedAt: toMillis(item.data().finishedAt) }));
}

// Saves one finished game to the player's history and updates their stats in ONE transaction.
// The game id makes it safe to call twice: the second call does nothing.
//   game: { id, mode: "online" | "bot", result: "win" | "loss" | "draw", myStones, opponentStones,
//           reason, opponentName, opponentRating?, botLevel?, moves }
export async function recordGame(uid, game) {
  requireFirebase();
  const profileRef = doc(db, "users", uid);
  const gameRef = doc(db, "users", uid, "games", game.id);
  return runTransaction(db, async (tx) => {
    const [gameSnap, profileSnap] = await Promise.all([tx.get(gameRef), tx.get(profileRef)]);
    if (gameSnap.exists()) return { saved: false };
    const profile = profileSnap.exists() ? toProfile(profileSnap) : null;
    const ratingBefore = profile?.rating ?? START_RATING;

    // only online games against people change the rating
    const score = game.result === "win" ? 1 : game.result === "draw" ? 0.5 : 0;
    const ratingAfter =
      game.mode === "online" ? nextRating(ratingBefore, game.opponentRating ?? START_RATING, score) : ratingBefore;

    tx.set(gameRef, { ...game, ratingBefore, ratingAfter, finishedAt: serverTimestamp() });
    tx.set(
      profileRef,
      {
        rating: ratingAfter,
        games: (profile?.games ?? 0) + 1,
        wins: (profile?.wins ?? 0) + (game.result === "win" ? 1 : 0),
        losses: (profile?.losses ?? 0) + (game.result === "loss" ? 1 : 0),
        draws: (profile?.draws ?? 0) + (game.result === "draw" ? 1 : 0),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    return { saved: true, ratingBefore, ratingAfter };
  });
}
