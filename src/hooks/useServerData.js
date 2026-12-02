import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { firebaseEnabled } from "../services/firebase.js";
import { getGameHistory, getLeaderboard, getProfile, recordGame, updateNickname } from "../services/profiles.js";

// Server data that is read from Firestore and cached by TanStack Query.
// (The live game and the online room are client state in Redux — no data is kept in both.)
export const profileKeys = {
  leaderboard: ["leaderboard"],
  profile: (uid) => ["profile", uid],
  games: (uid) => ["games", uid],
};

export function useLeaderboard() {
  return useQuery({
    queryKey: profileKeys.leaderboard,
    queryFn: () => getLeaderboard(25),
    enabled: firebaseEnabled,
    staleTime: 60_000, // ratings change only after games
  });
}

export function useProfile(uid) {
  return useQuery({
    queryKey: profileKeys.profile(uid),
    queryFn: () => getProfile(uid),
    enabled: firebaseEnabled && Boolean(uid),
    staleTime: 30_000,
  });
}

export function useGameHistory(uid) {
  return useQuery({
    queryKey: profileKeys.games(uid),
    queryFn: () => getGameHistory(uid),
    enabled: firebaseEnabled && Boolean(uid),
    staleTime: 30_000,
  });
}

export function useUpdateNickname(uid) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (nickname) => updateNickname(uid, nickname),
    onSuccess: (nickname) => {
      // show the new name at once, then refetch the lists that contain it
      queryClient.setQueryData(profileKeys.profile(uid), (old) => (old ? { ...old, nickname } : old));
      queryClient.invalidateQueries({ queryKey: profileKeys.leaderboard });
    },
  });
}

// After a finished game: history, profile stats and the leaderboard are out of date.
export function useRecordGame(uid) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (game) => recordGame(uid, game),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileKeys.profile(uid) });
      queryClient.invalidateQueries({ queryKey: profileKeys.games(uid) });
      queryClient.invalidateQueries({ queryKey: profileKeys.leaderboard });
    },
  });
}
