# ADR 0004 — Ties share a place and the next place is skipped (1, 1, 3)

* **Status:** accepted
* **Date:** 2026-12-03, confirmed by the owner on 2026-12-04
* **Applies to:** `src/domain/ranking.ts`, the result screen

## Context

The winner is the player with the highest total. The rules do not define a
tie-breaker, and the specification only says that tied players keep the same
place, without saying how the following places are numbered. Two conventions
are common:

| Convention | Totals 50, 50, 40, 30 | A place means |
| --- | --- | --- |
| Standard competition | 1st, 1st, **3rd**, 4th | how many players finished ahead, plus one |
| Dense | 1st, 1st, **2nd**, 3rd | how many different totals finished ahead, plus one |

While testing the app, the owner noticed the third player listed as 3rd after
a tie for first, and asked which one was right: neither is wrong, the
convention just had not been stated anywhere a player would see it.

## Decision

Standard competition ranking, as in sports (two gold medals mean no silver).
The owner considered dense ranking and kept this one.

* Tied players are listed in seating order. No tie-breaker is invented.
* When the optional "Bozó de boca vence na hora" rule ends the game, its player
  is 1st regardless of points, and everyone else is ranked from 2nd on with the
  same convention.

## Consequences

* A place tells each player how many others beat them: 3rd means two players
  finished ahead.
* Players used to dense ranking may be surprised. The rules screen and both
  READMEs explain the convention with an example.
* Switching to dense ranking is a change to `ranking.ts` and its tests only:
  nothing stores places, they are derived from the totals.
