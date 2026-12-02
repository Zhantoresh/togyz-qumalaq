import { createSlice, nanoid } from "@reduxjs/toolkit";

// Small pop-up messages (achievement unlocked, saved, errors). Only i18n keys are stored,
// so a toast is shown in the current language.
const toastsSlice = createSlice({
  name: "toasts",
  initialState: [],
  reducers: {
    toastShown: {
      reducer: (state, action) => {
        state.push(action.payload);
        if (state.length > 3) state.shift();
      },
      prepare: ({ kind = "info", key, params = {}, icon = null, duration = 4000 }) => ({
        payload: { id: nanoid(), kind, key, params, icon, duration },
      }),
    },
    toastDismissed: (state, action) => state.filter((toast) => toast.id !== action.payload),
  },
});

export const { toastShown, toastDismissed } = toastsSlice.actions;
export default toastsSlice.reducer;
export const selectToasts = (state) => state.toasts;
