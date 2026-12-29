# Build Status (as of this session)

This documents what was actually built and verified in this pass, versus what
remains on the roadmap from `kamisado-online-webapp-game/PLAN.md`. The full
five-phase roadmap (ranked ladders, tournaments, a 50+ stage campaign, etc.) is
a multi-week undertaking; this pass prioritized a deep, correct, tested
foundation over shallow coverage of every bullet in the plan.

The repo is web-only: the earlier Android app and its Kotlin engine were
removed and remain only in the git history.

## Shared rules engine - done, verified

`packages/engine/` (TypeScript) implements `IKamisadoEngine` and passes all 25
cases from `docs/TEST_SUITE_AND_EDGE_CASES.md`:

```
npm test -w @kamisado/engine                       # 40 tests: the 25 spec cases + clocks + next-round + non-baseline scoring
npm test -w @kamisado/ai                           # 21 tests: fast search core vs the reference engine + bot levels + game review
npm test -w kamisado-online-webapp-game            # 49 tests: puzzle catalogue, must-move, blunder guard, saved games, campaign, screen-reader text, service worker
npm test -w @kamisado/room-server                  # 6 tests: resignation + next-round validation
```

A fresh, independent adversarial review (a separate agent with no builder
context, given only the specs and the code) additionally fuzz-tested the
engine with its own scratch tests - including a 300-game randomized fuzzer and
a dedicated multi-node deadlock-cycle sweep - and found zero bugs across 10
targeted correctness checks (diagonal-push rejection, S3 turn-sequencing, S6/S8
immunity in multi-piece chains, exact range boundaries, mandatory-move/push,
Quadruple Sumo auto-win, and stale-position regressions).

The 8x8 colour matrix in `packages/engine/src/board.ts` is the authentic Kamisado board, supplied by the project owner:
every row and every column contains each of the eight colours exactly once,
and the two home rows are mirror images. (`docs/GAME_RULES_SPECIFICATION.md`
section 1.3's literal matrix had a transcription bug in two rows; the owner's
correction supersedes it.) Every fixture in the engine tests, the Academy
scenarios and the puzzles is verified against this board.

Two ambiguous corners of the spec required a judgment call, both reviewed and
endorsed by the independent pass: round wins always award a flat +1 point
regardless of the winning tower's Sumo rank (section 5.2's "worth 1/3/7/15
pts" language reads as flavor text paralleling the match-format thresholds,
not a scoring instruction - Test 15 is consistent with this reading; rounds
won by deadlock, timeout or resignation likewise score a flat +1 with no Sumo
promotion, via `awardRoundWin`, so matches can end that way), and the
official `regroupForNextRound` tower-reseating order (Rules F1-F4, which the
spec doesn't fully pin down) sorts by end-of-round advancement then column.

**House rule (owner's decision):** the shipped UIs do *not* use the official
fill-from-left/right regroup. Every round after the first restarts with each
tower back on the home square of its own colour - the same arrangement every
round - via `reseatForNextRound` (tested). Sumo ranks persist,
scores carry over and the loser of the previous round opens. The official
`regroupForNextRound` is still implemented and tested if the rule is ever
switched back.

## AI (`packages/ai/`) - built, tested against the reference engine

- `Position` is a mutable, allocation-free twin of the engine rules built for
  search (moves, Sumo pushes, colour lock, stymie chains, deadlock
  adjudication, Zobrist hashing). Iterative-deepening alpha-beta with a
  transposition table, move ordering and history heuristic; about 0.5-1 M
  nodes/s and depth 12 in ~35 ms on typical middlegames (measured with
  `npm run bench -w @kamisado/ai`).
- Verified by differential fuzzing against the reference engine (legal moves,
  and for every move the resulting state, pass chains, deadlocks, pushes and
  incremental hashes - including push-heavy positions, 30,000 dense positions
  that produce ~50 deadlock adjudications, and a hand-built deadlock), and
  by checking that its forced-win/forced-loss detection equals brute force on
  300 random positions.
- **Levels combine depth and evaluation noise**: Student (depth 2, heavy
  noise), Ronin (4, medium), Samurai (6, light), Dragon Master (up to 20 within
  1.5 s, no noise); noise never blurs a forced win/loss inside the horizon.
  Every decision starts from a cold transposition table (an earlier version
  shared one table between all searches, so a hint - or the other side in a
  bot-vs-bot test - leaked deeper knowledge into weaker levels and made the
  ladder look flatter than it is; a blind review caught this). With that fixed,
  noise-free depth matters a lot: depth 8 beats depth 2 93%, depth 6 beats 4
  76%, depth 12 beats 6 75%; evaluation weights matter little (variants within
  +-4% of the default).
  `npm run tournament -w @kamisado/ai` (300 games per step from openings that
  are still undecided at 10 plies, Dragon depth-capped at 12 for
  reproducibility) gives: Student over Apprentice 97%, Ronin over Student 84%,
  Samurai over Ronin 83%, Dragon Master over Samurai 79% (95% lower bounds
  94/80/78/74%).
- **Game review** (`review.ts`): every ply of a finished round is re-searched
  (depth 8, 6 in very wide positions) and classified best / good / inaccuracy /
  mistake / blunder / missed-win from the drop in win chance
  (`tanh(score/180)`, +-1 for forced results); each side gets an accuracy score.
  Tests cover a planted missed win and blunder, whole-game consistency and
  near-perfect accuracy for search-perfect play.

## Web app (`kamisado-online-webapp-game/`) - built and verified in a real browser

- Vite + React + TypeScript + Tailwind, consuming `@kamisado/engine` directly.
- 8x8 board with 180-degree perspective flip, colorblind symbol assist
  (toggleable and persisted in both hotseat/AI and room play, sharing one
  preference), procedural WebAudio sound effects (no external audio assets,
  mute preference also persisted).
- Local hotseat play, full match formats (Single/Standard/Long/Marathon) with
  Sumo ring UI and push highlighting, pass/deadlock handling, and a
  round-over modal with a single "Start round N" action.
- **Colour-lock feedback:** the tower the colour lock forces the active player
  to move is auto-selected (legal moves shown without a click) and ringed with
  a pulsing halo, in hotseat, vs-AI, online and puzzle play; on a free-choice
  opening move every movable tower gets a dashed ring; the turn banner names
  the forced colour. Last-move trail on the board.
- **Game modes:** the main game (`/play`) is a **single game** - one round,
  no Sumo towers. Multi-round play with Sumo promotion is its own mode, the
  **Sumo series** (`/series`: Short to 3, Long to 7, Marathon to 15). Both offer
  the computer, play locally (two players on one screen), or a friend online; online rooms default to a
  single game, and a room created from `/series` carries its format
  (`JOIN_ROOM.format`, read only by the joiner who creates the room).
- **chess.com-style layout:** warm charcoal surfaces, a left sidebar on desktop
  (icons only at 1024px, labels from 1280px), a top bar and tab bar on phones.
  Every board screen shares one layout (`GameLayout`): player strips hugging a
  board sized to the viewport, and a side panel of the same height. The colour
  lock shows in the strip of the player to move ("Move Red"). Coordinates sit
  inside the edge squares, move dots are flat and translucent so they never
  read as tower gems, and towers can be dragged as well as clicked.
- **Artwork:** drawn for this project as inline SVG. Lantern towers (a notched
  dark keep for Black, a smooth ivory one for Gold, `TowerPiece.tsx`) and one
  emblem per colour (`ui/Emblem.tsx`): mountain, leaf, flame, sun, blossom,
  moon, waves, fox. Emblems are on by default.
- **Fan-project notice:** a line at the top of every page plus a credits panel
  on the home page, linking to the Burley Games shop (`lib/links.ts`).
- **Hanko avatars:** computer levels and campaign characters each have a
  name-seal (one kanji in a coloured ink); online players get their initial.
- **Move list and review:** two plies per row with tower-colour dots and the
  stymie passes in between; click any move (or use the arrow keys / the
  `|< < > >|` bar) to see that position. A finished round opens a result card
  over the board (Rematch, Game review, New game); Game review runs in the side
  panel - accuracy per side, the swing graph, verdict counts and badges on
  each move. Resign is available in every game (it gives up the round in a series).
- **Sound:** procedural wood-knock move sounds, a start bell, pass and victory
  chimes, also in online rooms (still no audio assets).
- An AI Dojo with **five levels** (Apprentice, Student, Ronin, Samurai, Dragon
  Master), powered by `packages/ai` and run in a Web Worker so the page never
  freezes (see "AI" below). Vs-bot games also have **Undo** (takes back your
  move and the bot's reply; untimed games), a **Hint** button (best move drawn
  in teal), an optional **Blunder guard** (asks before a move that lets the bot
  win on its very next turn), **Rematch / Rematch with swapped sides**, and
  **autosave/resume** of unfinished untimed games (stored as the round-start
  position plus moves; a save is validated - setup, real board, 16 distinct
  towers - and replayed through the engine on load, and anything that fails is
  discarded; an error boundary shows a recovery card instead of a blank page).
- A 5-lesson interactive Academy, each lesson backed by a real engine-computed
  board position (not hand-drawn illustrations).
- Real-time multiplayer: a WebSocket room server (`packages/room-server/`,
  reusing the same engine) implementing the `JOIN_ROOM` / `SUBMIT_MOVE` /
  `RESIGN` / `SEND_EMOTE` protocol from `docs/DATA_MODELS_AND_PROTOCOL_SPEC.md`,
  plus room creation, shareable links, spectators, resignation, a civil
  4-emote reaction wheel with a toast for the incoming side, and a 60s
  disconnect-grace period (reconnecting with the same browser cancels the
  forfeiture countdown; failing to reconnect in time forfeits the round).
- Real time controls (Blitz 1+2 / Rapid 5+5 / Classical 15+0, or untimed),
  with a live per-player countdown, Fischer increments, and server/engine-
  enforced timeout adjudication (`tickClock` / `checkTimeout` in the engine).
- A Daily Puzzle mode: an engine-verified mate-in-X catalog
  (23 puzzles: mate in 1-3, rotating by calendar day; `puzzles.test.ts`
  proves each is a unique forced win in exactly N moves with Gold's replies
  forced, using the solver in `src/puzzles/solver.ts`) with move validation, a
  "Gold's reply is forced" auto-play for the opponent's turns, and a
  localStorage-backed solve streak.
- **Post-game analysis**: "Analyze" in the replay viewer runs the review in the
  worker with a progress bar and shows per-side accuracy, an evaluation graph,
  a verdict badge on every move, and draws the engine's better move on the
  board for any non-best move.
- **Campaign - The Dragon's Ascent** (`/campaign`): ten named opponents that
  climb Apprentice -> Dragon Master, alternating your colour and match length,
  each unlocked by beating the last; progress persists in localStorage; assists
  (undo, hint) and autosave are off; win/lose dialogs offer next opponent /
  try again. (Ten stages, not the 50+ of the plan.)
- **Keyboard and screen readers**: the board is one tab stop (roving tabindex;
  arrows, Home/End, PageUp/PageDown, Enter/Space), squares announce colour,
  occupant, selected / legal move / legal push / suggested, and a polite live
  region announces every move, whose turn it is and which tower must move.
- **Installable and offline** (PWA): manifest + icons, a build-generated service
  worker (network-first navigations, cache-first hashed assets, the bot worker
  precached), an Offline chip in the header. Verified against the production
  build: offline reloads of /play, /campaign, /puzzle and /academy, and a bot
  reply while offline. Online rooms obviously still need the network.
- A Replay/Analysis viewer for a just-finished round (local hotseat/AI or a
  room game): step forward/backward through every ply (each snapshot is the
  real post-move `GameState`, not re-simulated), click any notation line to
  jump to it, and export the full notation text.

All of this was driven with a real headless Chromium via Playwright, not just
typechecked: the production build (`npm run build`) succeeds, and browser runs
verified moves, Sumo push highlighting, the AI responding automatically over a
color-forced turn, two separate browser contexts playing the same room
in real time with moves/color-forcing/seat assignment propagating correctly,
a live Blitz clock counting down and correctly timing a player out after the
real 60 seconds elapsed, a disconnect/reconnect cycle correctly cancelling a
pending forfeiture while an unanswered one actually forfeits the round after
the grace period, the daily puzzle solving correctly (plus the wrong-move
path), and a genuine 5-move win from the true initial position
(found and verified directly against the engine first) replayed step-by-step
through the viewer, confirming ply 0 is the full 16-tower starting position
and each step matches. That process caught four real bugs (all fixed and
re-verified): a React 18 StrictMode double-invocation issue that
double-recorded every move, independently in the local-game hook and the
room-connection hook, and again in the puzzle page's streak-recording logic
- each time from calling an impure function (a ref mutation or a localStorage
write) inside a `setState` functional updater or directly during render,
instead of a plain event handler or `useEffect` - and an unhandled promise
rejection when `navigator.clipboard.writeText` is denied permission (now a
`copyToClipboard` helper that fails closed instead of throwing).

The latest round of changes (colour-lock halo, per-round reset, UI redesign)
was additionally verified with scripted Playwright runs against the real
engine: a full random hotseat round where the UI's tower positions were
compared to the engine after every ply and the forced tower was auto-selected
on every forced turn; round 2's arrangement compared identical to round 1's;
the replay viewer and round modal; a three-browser online room (Black, Gold,
spectator) including a server-side rejection of a spectator's next-round
request; vs-AI with a Blitz clock; settings persistence; solving today's
puzzle through the UI; a vs-Dragon-Master game (reply in ~1.5 s while the page
kept rendering at 30+ fps), hint, two undos back to the opening position,
reload + resume, the blunder guard's cancel / play-anyway, and a finished match
followed by "rematch, swap sides"; and no horizontal overflow at 390px.

A blind critic reviewed the final round's diff without seeing the author's
notes. It found nothing wrong in the review/worker,
campaign or hook logic. It did find, and these were fixed and re-verified:
(1) the service worker cached
*any* navigation response as the offline shell, so a 502 could poison it, and
`caches.match` could serve an older build's shell - now only good same-origin
pages are cached, the current cache is consulted first and the newest previous
generation is kept so an open old tab can still load its worker script (5 unit
tests run the real script against a stubbed Cache Storage; two fail on the old
behaviour); (2) the replay dialog opened from the round-over dialog was
unreachable by keyboard (focus stayed behind it) - a shared `useDialogFocus`
hook now traps focus, restores it on close, and a keyboard-only Playwright run
fails without it and passes with it; (3) the board swallowed Alt/Ctrl/Cmd+arrow
browser shortcuts; (4) the announcer read a human move twice once the bot
started thinking, and never announced stymie passes.

The final round (analysis, campaign, keyboard/screen reader, PWA) was
verified the same way, and every earlier browser script was re-run against the
new UI: all pass. New checks: analysis completes with accuracy, graph and a
drawn better move; a full campaign win unlocks the next stage, survives a
reload and leaves no stray Dojo save; a move played with the keyboard only plus
the exact announcer text; the service worker controls the page and everything
works offline; a keyboard-only pass through the replay dialog and a check that no announcement repeats the previous move; and a sweep of seven pages at 320 / 360 / 390 px, which found and
fixed a real 19 px horizontal overflow on the home page at 320 px. Those scripts
live outside the repo (scratch directory) - only the vitest suites above
are committed.

**Not built**: ranked ELO matchmaking/ladder, account systems, "play from this
position against a bot" branching in the replay viewer, friends lists,
tournaments, spectator theater, streamer overlays, cloud sync of campaign
progress (it lives in one browser's localStorage), and the roughly 27 further
puzzle stages a real "50+ stage" catalog would need (23 exist; 10 campaign
stages; Phases 3-5 of `PLAN.md`).

## How to run things

```bash
npm install                                   # from repo root (npm workspaces)
npm run test:engine                           # 40/40 TS engine tests
npm test -w @kamisado/ai                       # 21/21 AI tests (vitest)
npm test -w kamisado-online-webapp-game        # 49/49 web unit tests (vitest)
npm test -w @kamisado/room-server              # 6/6 room-server tests (vitest)
npm run dev:web                                # web app on :5173
npm run dev:room-server                        # room server on :8787
```
