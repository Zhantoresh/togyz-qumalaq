import { useEffect, useState } from "react";
import { useSound } from "./useSound.js";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Plays the sowing events of the last move one by one (async/await loop) and returns the
// board to draw meanwhile. The frames are temporary UI state, so they live here in useState,
// not in Redux. When the last event is shown, onFinished(animation.id) is called.
//   animation: { id, from: { pits, qazans, tuzdyk }, events } | null
// Returns { display: { pits, qazans, tuzdyk } | null, active: { pit, kind } | null, hand }
export function useSowingAnimation(animation, onFinished) {
  const play = useSound();
  const [frame, setFrame] = useState({ id: null, display: null, active: null, hand: 0 });

  useEffect(() => {
    if (!animation) return undefined;
    let cancelled = false;

    async function run() {
      const pits = [...animation.from.pits];
      const qazans = [...animation.from.qazans];
      const tuzdyk = [...animation.from.tuzdyk];
      const show = (active, hand) =>
        setFrame({ id: animation.id, display: { pits: [...pits], qazans: [...qazans], tuzdyk: [...tuzdyk] }, active, hand });

      const picked = animation.events[0]?.count ?? 1;
      const step = Math.min(150, Math.max(55, 1500 / picked)); // long moves play faster
      let hand = 0;

      for (const event of animation.events) {
        if (cancelled) return;
        switch (event.type) {
          case "pick":
            pits[event.pit] = 0;
            hand = event.count;
            show({ pit: event.pit, kind: "pick" }, hand);
            play("tap");
            await wait(step * 1.6);
            break;
          case "drop":
            pits[event.pit] += 1;
            hand -= 1;
            show({ pit: event.pit, kind: "drop" }, hand);
            play("click");
            await wait(step);
            break;
          case "drop-qazan":
            qazans[event.player] += 1;
            hand -= 1;
            show({ pit: event.pit, kind: "tuzdyk-drop" }, hand);
            play("qazan");
            await wait(step);
            break;
          case "capture":
            show({ pit: event.pit, kind: "capture" }, 0);
            play("capture");
            await wait(380);
            pits[event.pit] = 0;
            qazans[event.player] += event.count;
            show({ pit: event.pit, kind: "captured" }, 0);
            await wait(260);
            break;
          case "tuzdyk":
            tuzdyk[event.player] = event.pit;
            show({ pit: event.pit, kind: "tuzdyk" }, 0);
            play("tuzdyk");
            await wait(520);
            pits[event.pit] = 0;
            qazans[event.player] += event.count;
            show({ pit: event.pit, kind: "tuzdyk" }, 0);
            await wait(300);
            break;
          case "gather":
            for (let pit = event.player * 9; pit < event.player * 9 + 9; pit += 1) pits[pit] = 0;
            qazans[event.player] += event.count;
            show(null, 0);
            play("capture");
            await wait(400);
            break;
          default:
            break;
        }
      }
      if (!cancelled) {
        setFrame({ id: null, display: null, active: null, hand: 0 });
        onFinished(animation.id);
      }
    }

    if (prefersReducedMotion()) {
      play("click");
      onFinished(animation.id); // no step-by-step animation: show the result at once
    } else {
      run();
    }
    return () => {
      cancelled = true; // the page closed or a newer move started: stop this loop
    };
    // onFinished/play are stable callbacks; restart only for a new animation
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animation?.id]);

  // a frame of an older animation is never shown for a newer one
  return frame.id === animation?.id ? frame : { display: null, active: null, hand: 0 };
}
