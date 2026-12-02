# Тоғызқұмалақ · Togyz Qumalaq Online

**The traditional Kazakh board game of nine pebbles — in the browser, on your phone and offline.**
Play against a bot that thinks nine moves ahead, with a friend on one device, or online in real time.
The interface speaks **Қазақша, Русский and English**.

- 🎮 **Play:** https://zhantoresh.github.io/togyz-qumalaq/
- 💻 **Code:** https://github.com/Zhantoresh/togyz-qumalaq

![Start page](docs/screenshots/home.jpg)

## The idea

Togyz Qumalaq (*тоғыз* — nine, *құмалақ* — pebbles) is a mancala game that Kazakh herders played for
centuries on a wooden board or on holes dug in the steppe. Today it is a national sport with official
championships, but there are very few good digital versions, and almost none in Kazakh.

This project brings the game to the web as a polished, installable app:

- **Not a CRUD demo — a real game.** A pure, unit-tested rules engine (sowing, captures, the tuzdyk and
  all its restrictions, end of game) and an AI opponent with **minimax + alpha-beta pruning** running in a
  **Web Worker**.
- **Cultural, not generic.** Walnut, felt and "night steppe" boards, a hand-drawn *qoshqar muiz* (ram's
  horn) ornament, a dombyra-like pluck for the tuzdyk (Karplus–Strong synthesis), bots named
  *Lamb, Horse and Eagle*, Kazakh as the default language.
- **Fun.** Animated sowing stone by stone with wooden clicks, glowing playable holes, confetti, achievements,
  an Elo leaderboard, invite links for online games.
- **Works everywhere.** From a 320 px phone (the board turns vertical) to a desktop, keyboard playable,
  installable as a PWA and fully playable offline.

## Screenshots

| Desktop game (Russian) | Phone, dark mode, Pass & Play |
| --- | --- |
| ![Game vs bot](docs/screenshots/game-desktop.jpg) | ![Phone](docs/screenshots/phone-dark.jpg) |

| Interactive rules (Kazakh) | Victory | Online invite |
| --- | --- | --- |
| ![Rules](docs/screenshots/rules-kk.jpg) | ![Victory](docs/screenshots/victory.jpg) | ![Invite](docs/screenshots/online-invite.jpg) |

## How to play (short)

1. Each player has **9 holes (otau)** with **9 stones** each and a store — the **qazan**. 162 stones in total.
2. **Move:** take all stones from one of your holes and sow them one by one counter-clockwise; the first
   stone goes back into the same hole (a single stone just moves to the next hole).
3. **Capture:** if your last stone makes an **even** number in an opponent's hole, you take them all.
4. **Tuzdyk:** if it makes **exactly 3**, that hole becomes your tuzdyk — every stone that falls in it later
   is yours. One per game, never the 9th hole, not the same number as the opponent's tuzdyk.
5. **More than 81 stones wins**, 81 : 81 is a draw. If a player cannot move, the opponent takes the
   stones left on their side.

The app has an interactive 7-step lesson on a live board (**How to play**).

## Features

| | |
| --- | --- |
| **vs Bot** | Lamb (random), Horse (greedy), Eagle (iterative-deepening minimax with alpha-beta, ~9 plies in 1.2 s). Runs in a Web Worker — the UI never freezes. Undo, choose first/second/random side. |
| **Pass & Play** | Two players on one device, the board turns to the player to move, named players, rematch with swapped sides. |
| **Online** | Create a room → 5-letter code + share link (`/room/:code`). Real-time moves through Firestore `onSnapshot`, presence dots, a 90 s turn timer with "claim the win", resign, rematch (sides swap), reconnect-safe (the game is rebuilt from the move list). |
| **Accounts** | Firebase Auth (Google, email/password). Profile with editable nickname, Elo rating, W/L/D, recent games. |
| **Leaderboard** | Top players by rating. |
| **Achievements** | 7 achievements with toasts, kept on the device and synced to the profile. |
| **Rules lesson** | 7 steps, each with a live board and the move to try. |
| **3 languages** | Kazakh, Russian, English — everything is translated, plural forms, `<html lang>`, browser language detection (fallback: Kazakh). |
| **Settings** | Board theme (Walnut / Felt / Night steppe), light / dark / system, sound, bot level, board flipping, install button. |
| **PWA** | Manifest + icons, hand-written service worker with a versioned pre-cache of the whole build, offline play, online/offline indicator, "update available" banner, home-screen shortcuts. |
| **Accessibility** | Keyboard play (arrows + Enter), focus styles, aria-labels with stone counts, `prefers-reduced-motion`, 44 px touch targets. |

## Architecture — how every topic of the course is used

```
src/
  engine/        pure game rules (togyz.js) + bot (ai.js) + Vitest tests — no React
  workers/       bot.worker.js — the bot search in a Web Worker
  features/      Redux Toolkit slices: game, room, settings, progress, ui (toasts)
  store/         configureStore, localStorage persistence
  services/      Firebase (auth, profiles, rooms), bot client, sound, service worker, achievements, Elo
  hooks/         useGame, useBotTurn, useSowingAnimation, useRoom, useServerData (TanStack Query),
                 useTranslation, useSettings, useSound, useOnlineStatus, useGameClock, useAuth …
  i18n/          kk.js, ru.js, en.js + a tiny translate() with placeholders and plural forms
  components/    Board, Stones, PlayerCard, MoveHistory, GameOverDialog, Header, RequireAuth …
  pages/         Home, PlayBot, PlayLocal, OnlineLobby, Room, Rules, Leaderboard, Profile, Login, Settings, 404
  styles/        design tokens, layout, board, game, pages
public/sw.js     the service worker
firestore.rules  security rules
```

| Course topic | Where in this app |
| --- | --- |
| **JavaScript async** | Web Worker messages wrapped in Promises with request ids (`services/botClient.js`); the sowing animation is an `async/await` loop (`hooks/useSowingAnimation.js`); Firestore transactions; `setTimeout`/`setInterval` timers with cleanup. |
| **React basics** | Function components and props (`Board` is purely presentational and reused by the game, the rules lesson and the start page), state, lists with keys, controlled forms with validation (login, nickname, Pass & Play names, room code). |
| **Hooks** | Custom hooks for every concern: `useGame`, `useBotTurn`, `useRoom`, `useSowingAnimation`, `useTranslation`, `useSound`, `useOnlineStatus` (`useSyncExternalStore`), `useGameClock`, `useNow`. |
| **SPA & local persistence** | Settings, progress and an unfinished offline game are saved to `localStorage` and restored after a reload (`store/persist.js`). |
| **Effects & API** | `useEffect` subscriptions with cleanup (`onSnapshot`, heartbeats, intervals); loading / error / empty / retry states on every network page (`StateMessage`). |
| **React Router** | `HashRouter` (GitHub Pages), nested routes under a shared layout, dynamic `/room/:code`, protected routes (`RequireAuth` → `/login` and back via `location.state`), lazy pages with `Suspense`, 404. |
| **Firebase Auth + TanStack Query** | Auth in a context (`AuthProvider`); server data — leaderboard, profiles, history — with TanStack Query: query keys, `staleTime`, `useMutation`, invalidation after a finished game (`hooks/useServerData.js`). |
| **PWA** | Manifest, icons, hand-written service worker with a build-hash version and a pre-cache list injected by a Vite plugin (`vite.config.js`), update banner, install button, offline play. |
| **Redux Toolkit** | `configureStore` with 5 slices; `createAsyncThunk` with `condition`, `requestId` guards and pending/fulfilled/rejected for the bot move, creating/joining a room, sending a move, resign, timeout, rematch; memoized selectors with `createSelector` (`selectLegalMoves`, `selectScore`, `selectGameOver`, `selectMovePairs`, `selectCanPlay`). `useSelector`/`useDispatch` only inside hooks. |

**Who owns which data (no duplicates):** the live game and the online room are client state in **Redux**;
read-only server data (leaderboard, profiles, history) lives in **TanStack Query**; the signed-in user is
in **AuthContext**; temporary UI (dialog open, form fields, animation frames) is local `useState`.

## Run locally

```bash
git clone https://github.com/Zhantoresh/togyz-qumalaq.git
cd togyz-qumalaq
npm install
cp .env.example .env.local   # fill in your Firebase web config (optional — see below)
npm run dev                  # http://localhost:5173/togyz-qumalaq/
npm test                     # engine and bot tests (Vitest)
npm run lint
npm run build && npm run preview   # production build with the service worker
npm run deploy                     # build + publish dist/ to GitHub Pages
```

Without `.env.local` the game still works: vs Bot, Pass & Play, rules and settings need no server;
online pages show a "not set up" message.

## Firebase setup

1. Create a project in the [Firebase Console](https://console.firebase.google.com).
2. **Authentication** → enable **Google** and **Email/Password**; in *Settings → Authorized domains* add
   your GitHub Pages domain (e.g. `zhantoresh.github.io`).
3. **Firestore Database** → create a database in production mode.
4. **Firestore → Rules** → paste [`firestore.rules`](firestore.rules) → **Publish**
   (or `firebase deploy --only firestore:rules`).
5. **Project settings → Your apps → Web** → copy the config into `.env.local` (see `.env.example`).

Data model: `users/{uid}` (public profile), `users/{uid}/games/{id}` (private history),
`rooms/{code}` (online game: players, the list of moves, result, round, rematch, presence).
The position is never stored — it is rebuilt from the moves with the engine, so the two players can never
disagree about the board.

**Honest limits.** Moves are validated by the engine inside a Firestore transaction and the rules allow only
room players to write, one move at a time, and a realistic rating step; a determined cheater could still
write their own client. Fully server-side validation would need Cloud Functions (a paid plan), which is out
of scope for this project.

## Prompt

The app was generated with AI from this exact prompt:

```text
Build a complete, production-quality React web app called "Togyz Qumalaq Online" — a digital version of Togyz Qumalaq (Тоғызқұмалақ), the traditional Kazakh two-player mancala board game. It must feel like a polished game, not a CRUD demo: original, fun, visually striking, fully functional, responsive (from 320px phones to desktop) and deployed to GitHub Pages at https://zhantoresh.github.io/togyz-qumalaq/.

GAME RULES (implement exactly, as a pure, unit-tested game engine in plain JavaScript):
- Two players, each owns a row of 9 holes (otau) numbered 1–9 and a store (qazan). 162 stones; every hole starts with 9.
- A move: the player takes ALL stones from one of their non-empty holes and sows them counter-clockwise, one per hole, starting WITH the hole they were taken from (the first stone goes back into it). If the hole has exactly 1 stone, it is moved to the next hole and the origin becomes empty.
- Capture: if the last stone lands in an opponent's hole and makes its count even, the player takes all stones from that hole into their qazan.
- Tuzdyk: if the last stone lands in an opponent's hole and makes its count exactly 3, that hole becomes the player's tuzdyk (its stones go to the player's qazan), unless: it is the opponent's 9th hole, the player already has a tuzdyk, or the opponent's tuzdyk has the same hole number. From then on, every stone that lands in a tuzdyk goes to its owner's qazan. Each player can have only one tuzdyk per game.
- The game ends when a player has more than 81 stones (win), both have 81 (draw), or a player cannot move (all their holes empty): then the opponent takes all stones remaining on their own side into their qazan and the game is scored.
- Engine API: createInitialState(), getLegalMoves(state), applyMove(state, hole) returning the new state plus a step-by-step list of sowing events (for animation), isGameOver(state), getWinner(state). Cover the rules with Vitest tests (sowing, single-stone move, capture, every tuzdyk restriction, end of game).

GAME MODES:
1. Play vs Bot — three levels: Easy (random legal move), Medium (greedy: best immediate gain), Hard (minimax with alpha-beta pruning, depth 6+, evaluation = store difference + tuzdyk value + mobility). The bot runs in a Web Worker so the UI never freezes; show a "Bot is thinking…" state.
2. Pass & Play — two people on one device; the board can flip for the current player.
3. Online vs a friend — create a room and get a short code plus an invite link (/room/:code); the friend joins; moves sync in real time through Cloud Firestore (onSnapshot). Show who is online, whose turn it is, a turn timer, rematch and resign buttons, and handle reconnects and the opponent leaving.

FEATURES:
- Animated sowing: stones travel hole by hole with a short delay and a soft wooden "click" sound; captures and a new tuzdyk get a highlight animation; legal holes glow on the player's turn; the last move is marked.
- Undo (vs Bot and Pass & Play), a move history list in the official notation, and the score of both qazans.
- Interactive tutorial on /rules: explains each rule with a small live board the user can click through step by step.
- Accounts: Firebase Authentication (Google and email/password). Online play, profile and saving results require login (protected routes that redirect to /login and back).
- Profile: nickname, avatar, rating (simple Elo), wins/losses/draws, recent games.
- Global leaderboard (top players by rating) and personal game history, loaded from Firestore.
- Achievements (e.g. "First tuzdyk", "Win with 100+ stones", "Beat the Hard bot").
- Multilingual interface in three languages: Kazakh (Қазақша), Russian (Русский) and English. A language switcher in the header; every text in the app, including the rules tutorial, bot messages, errors and achievements, is translated; the chosen language is remembered; the first visit picks the language from the browser and falls back to Kazakh; the <html lang> attribute is updated.
- Settings: sound on/off, board theme (Walnut, Felt, Night Steppe), bot level, language.
- An unfinished game vs the bot and the settings are saved in localStorage and restored after reload.

TECH STACK AND ARCHITECTURE (the app must show the topics of my React course):
- Vite + React (function components, props, state, controlled forms, lists with keys, custom hooks such as useSound, useOnlineStatus, useGameClock, useTranslation).
- React Router with HashRouter: /, /play/bot, /play/local, /room/:code, /rules, /leaderboard, /profile, /login, 404; a shared layout with nested routes; protected routes; lazy-loaded pages with a fallback.
- Redux Toolkit for the client game state: a game slice (board, turn, tuzdyks, stores, history for undo, animation queue), a room slice for the online room and a settings slice (including the language); createAsyncThunk for the bot move, creating/joining a room and sending a move, each with pending/fulfilled/rejected handling; memoized selectors with createSelector (legal moves, score, game-over status). useSelector/useDispatch only inside custom hooks; components stay presentational.
- TanStack Query for server data: leaderboard, game history and player profiles (query keys, staleTime, invalidation after a finished game). Redux and TanStack Query must not store the same data.
- Internationalization without an extra library: one dictionary file per language (kk, ru, en) with the same keys, a useTranslation hook returning t(key, params) with simple placeholders and plural forms, and a missing key falling back to English.
- Firebase: Authentication + Cloud Firestore, config from environment variables (.env.local, with .env.example committed), Firestore security rules included in the repo (only room players can write moves, only the owner can edit a profile).
- Async JavaScript done right: Web Worker messaging wrapped in Promises, async/await animation sequence, loading / error / empty / retry states wherever there is network, useEffect subscriptions with cleanup.
- Progressive Web App: web app manifest with icons, a hand-written service worker with versioned pre-cache of the build, installable on a phone, Play vs Bot and Pass & Play work fully offline, an online/offline indicator, an offline notice for online-only pages and an "update available" banner.

DESIGN:
- A distinctive look inspired by Kazakh culture: warm wood and felt textures, gold and deep blue accents, a subtle "qoshqar muiz" ornament in headers and borders, round glossy stones. Smooth but tasteful animations, respects prefers-reduced-motion. Light and dark appearance.
- Mobile-first: on phones the board is vertical and easy to tap (targets at least 44px); on desktop it is horizontal with side panels for history and players. Layouts must also fit the longer Kazakh and Russian texts.
- Accessible: keyboard play (arrow keys + Enter), focus styles, aria-labels with stone counts, sufficient contrast.

DELIVERABLES:
- Clean folder structure (engine/, features/ (Redux slices), hooks/, services/ (Firebase), workers/, i18n/, components/, pages/, styles/), lint passes, the build works, deployed with gh-pages.
- README.md with: project idea and why it is original, how to play, features, screenshots, architecture (how every course topic is used), how to run locally and set up Firebase, the deployed link, and this exact prompt.
```
