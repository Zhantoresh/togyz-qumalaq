import { chooseMove } from "../engine/ai.js";

// Talks to the bot Web Worker with Promises:
//   const { hole } = await askBot(state, "hard");
// Every request gets an id; the worker answers with the same id, so answers never get mixed up.

const MIN_THINK_MS = 450; // even an instant answer waits a little — it feels like a real opponent

let worker = null;
let nextId = 1;
const pending = new Map(); // id -> { resolve, reject }

function getWorker() {
  if (worker || typeof Worker === "undefined") return worker;
  try {
    worker = new Worker(new URL("../workers/bot.worker.js", import.meta.url), { type: "module" });
    worker.addEventListener("message", (event) => {
      const { id, error, ...result } = event.data;
      const request = pending.get(id);
      if (!request) return;
      pending.delete(id);
      if (error) request.reject(new Error(error));
      else request.resolve(result);
    });
    worker.addEventListener("error", (event) => {
      // the worker crashed: fail every waiting request and start a new worker next time
      for (const request of pending.values()) request.reject(new Error(event.message || "Bot worker error"));
      pending.clear();
      worker?.terminate();
      worker = null;
    });
  } catch {
    worker = null; // no module workers in this browser: fall back to the main thread
  }
  return worker;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function askBot(state, level) {
  const startedAt = Date.now();
  const bot = getWorker();
  let result;
  if (bot) {
    const id = nextId++;
    result = await new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      bot.postMessage({ id, state, level });
    });
  } else {
    await wait(0); // let React paint "thinking…" first
    result = chooseMove(state, level, { timeLimitMs: 600 });
  }
  const spent = Date.now() - startedAt;
  if (spent < MIN_THINK_MS) await wait(MIN_THINK_MS - spent);
  return result;
}
