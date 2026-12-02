import { chooseMove } from "../engine/ai.js";

// Runs the bot search in a separate thread, so the board keeps animating while the bot thinks.
// Message in:  { id, state, level }
// Message out: { id, hole, depth, nodes } or { id, error }
self.addEventListener("message", (event) => {
  const { id, state, level } = event.data;
  try {
    const result = chooseMove(state, level);
    self.postMessage({ id, ...result });
  } catch (err) {
    self.postMessage({ id, error: err.message });
  }
});
