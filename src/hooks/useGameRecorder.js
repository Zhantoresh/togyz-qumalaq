import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { ratingChanged, resultRecorded } from "../features/game/gameSlice.js";
import { gameFinished, selectUnlockedIds } from "../features/progress/progressSlice.js";
import { toastShown } from "../features/ui/toastsSlice.js";
import { achievementById, earnedAchievements } from "../services/achievements.js";
import { addAchievements } from "../services/profiles.js";
import { useAuth } from "./useAuth.js";
import { useRecordGame } from "./useServerData.js";
import { useSound } from "./useSound.js";

// When a game ends (and its last move has finished animating), once per game:
//   - updates local stats and achievements (Redux, saved in localStorage) and shows toasts
//   - signed in: saves the game to Firestore history (online games also change the rating)
// Returns what the game-over dialog shows: { newAchievements, ratingChange }.
//   options: { mySide, gameId, opponentName, opponentRating }  (mySide null = Pass & Play)
export function useGameRecorder({ mySide, gameId, opponentName, opponentRating }) {
  const dispatch = useDispatch();
  const play = useSound();
  const { user } = useAuth();
  const game = useSelector((state) => state.game);
  const unlocked = useSelector(selectUnlockedIds);
  const record = useRecordGame(user?.uid);
  const busy = useRef(false);

  const { position, mode, recorded, animation, botLevel, moves } = game;
  const finished = Boolean(position.result) && !animation;

  useEffect(() => {
    if (!finished || recorded || busy.current || !mode) return;
    busy.current = true;
    const id = gameId ?? game.id;
    const stateId = game.id; // the id of the game in the store (online: "<code>-<round>")

    if (mySide == null) {
      // Pass & Play: no "me" — just a sound and the dialog
      play("win");
      dispatch(resultRecorded());
      busy.current = false;
      return;
    }

    const winner = position.result.winner;
    const outcome = winner === null ? "draw" : winner === mySide ? "win" : "loss";
    play(outcome === "loss" ? "lose" : "win");

    const earned = earnedAchievements({ mode, mySide, position, botLevel });
    const fresh = earned.filter((achievement) => !unlocked.includes(achievement));
    dispatch(gameFinished({ outcome, achievements: earned }));
    for (const achievement of fresh) {
      dispatch(toastShown({ kind: "achievement", key: `achievements.${achievement}.title`, icon: achievementById(achievement)?.icon }));
    }
    dispatch(resultRecorded({ newAchievements: fresh }));

    if (user && (mode === "bot" || mode === "online")) {
      const entry = {
        id,
        mode,
        result: outcome,
        myStones: position.qazans[mySide],
        opponentStones: position.qazans[1 - mySide],
        reason: position.result.reason,
        opponentName: opponentName ?? "",
        moves: moves.length,
        ...(mode === "bot" ? { botLevel } : { opponentRating: opponentRating ?? 1200 }),
      };
      record
        .mutateAsync(entry)
        .then((saved) => {
          if (saved?.saved && mode === "online") {
            dispatch(ratingChanged({ gameId: stateId, change: { before: saved.ratingBefore, after: saved.ratingAfter } }));
          }
          if (fresh.length) return addAchievements(user.uid, fresh);
          return undefined;
        })
        .catch(() => dispatch(toastShown({ kind: "error", key: "errors.saveFailed" })))
        .finally(() => {
          busy.current = false;
        });
    } else {
      busy.current = false;
    }
    // the effect reacts to the end of the game; other values are read at that moment
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished, recorded, mode]);

  return game.summary;
}
