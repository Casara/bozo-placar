# ADR 0005 — Reordering players with pointer events, without a library

* **Status:** accepted
* **Date:** 2026-12-03 (recorded on 2026-12-04, after the fact)
* **Applies to:** `src/ui/components/PlayerList.tsx`

## Context

The specification asks for the players to be reordered by drag-and-drop before
a game, with an accessible alternative. The app is used mostly on phones and
tablets, so dragging has to work with a finger. The project avoids libraries
without a concrete reason (see `AGENTS.md`).

## Options

1. **The HTML5 drag-and-drop API** (`draggable`, `dragstart`, `drop`): built in,
   but designed around a mouse. Its events are not reliably fired for touch
   input in mobile browsers, which is where this app is used.
2. **A drag-and-drop library**: handles touch, keyboard and animation, for one
   short list on one screen, at the cost of a dependency to keep updated.
3. **Pointer events** on a drag handle: `pointerdown` with
   `setPointerCapture`, `pointermove` to find the row under the pointer,
   `pointerup` to finish. Pointer events cover mouse, pen and touch alike.

## Decision

Option 3, with two alternatives that need no dragging at all:

* **Up and down buttons** on every row, which also work for anyone who cannot
  or does not want to drag;
* **Arrow keys** on the focused drag handle;
* an `aria-live` region announcing the new position after every move.

The handle sets `touch-action: none`, so dragging it does not scroll the page.

## Consequences

* **Checked:** with a headless Chrome, a mouse drag and a real touch drag (CDP
  touch events, not mouse emulation) both reordered the list, and so did the up
  and down buttons. The `aria-live` announcement has not been checked with a
  screen reader yet.
* **No dependency**, and a few dozen lines of dragging code that only this
  list uses.
* **Simpler feedback than a library:** rows swap places while the finger moves,
  without a floating copy of the row or animation. Enough for lists of 2 to 12
  players; revisit if reordering grows elsewhere in the app.
