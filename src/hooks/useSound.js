import { useCallback } from "react";
import { useSelector } from "react-redux";
import { sounds } from "../services/sound.js";

// const play = useSound();  play("click")  — silent when sound is off in the settings
export function useSound() {
  const enabled = useSelector((state) => state.settings.sound);
  return useCallback(
    (name) => {
      if (!enabled) return;
      try {
        sounds[name]?.();
      } catch {
        // audio is a nice extra; never break the game because of it
      }
    },
    [enabled],
  );
}
