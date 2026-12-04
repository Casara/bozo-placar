# ADR 0001 — A game is its list of moves

* **Status:** accepted
* **Date:** 2026-12-03 (recorded on 2026-12-04, after the fact)
* **Applies to:** `src/domain/game.ts`, the saved-game format (`SCHEMA_VERSION` 1)

## Context

The app has to show, after every move: whose turn it is, the round, every cell
of the score sheet, each total, and whether the game is over. It also has to
undo the last move (the specification asks for one level; more is welcome), save
the game after every change, and recover it when the page is reopened, possibly
from data that was truncated, edited by hand or written by an older version.

General Bozó makes the turn structure rigid: every player makes exactly one move
per round, always in the seating order set before the game, for ten rounds, one
category per round.

## Options

1. **Store the state.** Keep the sheet, the totals, the current player and the
   round, and update them on every move. Undo needs a separate history (a stack
   of previous states or of inverse operations).
2. **Store the moves, derive the state.** Keep only the configuration (mode,
   players, house rule) and the ordered list of moves. Everything else is
   computed from them.

## Decision

Option 2. `Game` is `{ config, moves[] }`. `getState` derives the turn, the
round, the sheet, the totals, the end of the game and the last move. Move `i`
belongs to player `i % players.length`; the round is `floor(i / players) + 1`.

* `play` validates a move against the derived state and returns a new game
  with the move appended.
* `undo` is `moves.slice(0, -1)`.
* `loadGame` does not trust a save: it rebuilds the game by replaying every
  saved move through `play`, so a save that breaks the rules is reported as
  invalid and the user is offered to discard it.

## Consequences

* **The saved state cannot contradict itself.** There is no stored total that
  disagrees with the cells, or current player that disagrees with the number of
  moves: none of them is stored.
* **Undo is unlimited and free**, back to the first move, including after the
  game has ended (also after a Bozó de boca ended it early).
* **Recovery doubles as validation**, with no separate validator to keep in
  step with the rules.
* **Cost:** the whole state is recomputed from the moves. A game has at most
  10 rounds × 12 players = 120 moves, so this is negligible.
* **Constraint:** "move `i` belongs to player `i % n`" holds only because no
  turn is ever skipped and players never change mid-game. Letting a player
  leave, join or pass would need turns to be recorded explicitly (for example,
  the player index in each move) and a `SCHEMA_VERSION` bump.
* Never add stored fields that duplicate derived state (see the invariants in
  `AGENTS.md`).
