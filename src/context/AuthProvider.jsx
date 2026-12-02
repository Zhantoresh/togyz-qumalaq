import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useDispatch, useStore } from "react-redux";
import { AuthContext } from "./AuthContext.js";
import { signOut as signOutRequest, subscribeToAuth } from "../services/auth.js";
import { addAchievements, ensureProfile } from "../services/profiles.js";
import { achievementsSynced, progressSwitched } from "../features/progress/progressSlice.js";
import { profileKeys } from "../hooks/useServerData.js";
import { loadProgress, progressForSignIn } from "../store/progressStorage.js";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const store = useStore();

  useEffect(
    () =>
      subscribeToAuth((nextUser) => {
        setUser(nextUser);
        setLoading(false);

        // signed out: back to the guest's own progress (never the previous account's)
        if (!nextUser) {
          dispatch(progressSwitched(loadProgress(null)));
          return;
        }

        // signed in: this account's progress (+ guest progress of this device, moved in once)
        dispatch(progressSwitched(progressForSignIn(nextUser.uid)));

        // first login creates the profile; then device and cloud achievements of THIS account are merged
        ensureProfile(nextUser)
          .then((profile) => {
            queryClient.setQueryData(profileKeys.profile(nextUser.uid), profile);
            const progress = store.getState().progress;
            if (progress.owner !== nextUser.uid) return undefined; // switched account meanwhile
            dispatch(achievementsSynced(profile.achievements));
            const missing = progress.achievements.map((item) => item.id).filter((id) => !profile.achievements.includes(id));
            if (missing.length) return addAchievements(nextUser.uid, missing);
            return undefined;
          })
          .catch(() => {
            // offline or rules not deployed yet: the profile query will retry on its own
          });
      }),
    [queryClient, dispatch, store],
  );

  const value = useMemo(
    () => ({
      user,
      loading,
      signOut: async () => {
        await signOutRequest();
        queryClient.removeQueries({ queryKey: ["games"] }); // personal data must not stay in the cache
      },
    }),
    [user, loading, queryClient],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}