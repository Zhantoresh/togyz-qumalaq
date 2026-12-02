import { createSlice } from "@reduxjs/toolkit";

// Achievements and simple stats of the player who uses the app right now.
//   owner: null  → a guest (not signed in)
//   owner: uid   → a signed-in player
// Every owner has their own copy in localStorage (store/progressStorage.js), so two accounts
// on the same device never share achievements.
export function createProgress(saved = {}, owner = null) {
  return {
    owner,
    achievements: Array.isArray(saved.achievements) ? saved.achievements : [], // [{ id, unlockedAt }]
    stats: { played: 0, wins: 0, losses: 0, draws: 0, ...saved.stats },
  };
}

const progressSlice = createSlice({
  name: "progress",
  initialState: createProgress(),
  reducers: {
    // payload: { outcome: "win" | "loss" | "draw", achievements: [ids earned by this game] }
    gameFinished: (state, action) => {
      const { outcome, achievements } = action.payload;
      state.stats.played += 1;
      if (outcome === "win") state.stats.wins += 1;
      if (outcome === "loss") state.stats.losses += 1;
      if (outcome === "draw") state.stats.draws += 1;
      for (const id of achievements) {
        if (!state.achievements.some((item) => item.id === id)) {
          state.achievements.push({ id, unlockedAt: Date.now() });
        }
      }
    },
    // achievements from the cloud profile (earned on another device) → shown here too
    achievementsSynced: (state, action) => {
      for (const id of action.payload) {
        if (!state.achievements.some((item) => item.id === id)) state.achievements.push({ id, unlockedAt: null });
      }
    },
    // sign in / sign out: show the progress of the new owner (prepared by AuthProvider)
    progressSwitched: (_state, action) => action.payload,
  },
});

export const { gameFinished, achievementsSynced, progressSwitched } = progressSlice.actions;
export default progressSlice.reducer;

export const selectProgress = (state) => state.progress;
export const selectUnlockedIds = (state) => state.progress.achievements.map((item) => item.id);