# ADR 0002 — No backend: the game lives in the browser's localStorage

* **Status:** accepted
* **Date:** 2026-12-03 (recorded on 2026-12-04, after the fact)
* **Applies to:** `src/storage/`, hosting on GitHub Pages

## Context

The specification (`docs/especificacao.md`) rules out a backend, accounts and a
remote database, asks for the last game to be kept in the browser, and asks for
the app to work offline. The game is played around one table, usually with a
single phone or tablet keeping the score.

What is stored is small: the current game (configuration plus at most 120
moves, see [ADR 0001](adr-0001-game-as-list-of-moves.md)), the last players'
names and the theme preference.

## Options

1. **localStorage**: synchronous, string-only, a few megabytes per origin.
2. **IndexedDB**: asynchronous, structured, much larger quotas.
3. **A backend with sync**: excluded by the specification.

## Decision

localStorage, behind a small `KeyValueStore` interface (`src/storage/store.ts`)
so the storage code is tested against an in-memory store. IndexedDB would add
asynchronous code and more failure modes for a few kilobytes of JSON.

## Consequences

* **The game exists on one device only.** Nothing syncs between phones, tablets
  or computers, and clearing the browser data erases it. The setup screen and
  both READMEs say so.
* **The origin is shared.** GitHub Pages serves every project site of an account
  from `casara.github.io`, and they all share one localStorage. Every key is
  prefixed with `bozo-placar:` so the apps don't collide, and nothing sensitive
  is ever stored (see `SECURITY.md`): any of those sites can read the keys.
* **Storage can be missing or full** (disabled storage, some private modes,
  quota). `browserStore()` then falls back to an in-memory store and the setup
  screen warns that the game will not survive a reload; saving never throws.
* **Offline is the default**, not a mode: the service worker precaches the
  build, and nothing needs the network once loaded.
* **If syncing is ever wanted**, the cheapest step is export and import of a
  game (for example as a file or a link), which needs no server. A backend
  would mean revisiting this ADR and the specification.
