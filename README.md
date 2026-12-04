# Bozó Placar

[![CI](https://github.com/Casara/bozo-placar/actions/workflows/ci.yml/badge.svg)](https://github.com/Casara/bozo-placar/actions/workflows/ci.yml)
[![Deploy](https://github.com/Casara/bozo-placar/actions/workflows/pages.yml/badge.svg)](https://github.com/Casara/bozo-placar/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A score keeper for in-person games of **General Bozó**, the Brazilian dice
game. You roll real dice in a real cup; the app replaces the paper score
sheet. It does not roll dice.

Leia isto em [português (Brasil)](README.pt-BR.md).

**Open it:** <https://casara.github.io/bozo-placar/>

## Features

- Records a move in at most three taps: category, option, confirm. The
  points for every option are shown before you choose.
- **Normal** and **De Boca** modes (+5 points for Full, Seguida, Quadra or
  Bozó on the first throw), plus the optional traditional rule "Bozó de
  boca wins on the spot".
- "Queimar jogada" (burn a category with zero), shown differently from an
  empty category.
- Turn and round control, undo (as many moves back as you like, even after
  the game ends), final ranking with ties, and a bar per player showing
  how much of the total came from faces and how much from combinations.
- The full score sheet: players as rows on tablets and computers,
  transposed on phones.
- The rules, in the app, with the point values the app actually uses, and
  the printable rules and score sheet as a PDF.
- Share the app, or a game's final ranking as text, through the phone's
  share sheet (WhatsApp, Telegram, e-mail...); where there is none, the
  text is copied.
- Light, dark and system themes.
- Installable as an app (PWA), works offline, keeps the screen on during a
  game. The setup screen offers the installation: a button on Android and
  computers, instructions on iPhone (Share → Add to Home Screen).

## Ranking and ties

The rules don't say how to number places after a tie, and there are two
common conventions:

| Convention | Totals 50, 50, 40, 30 | A place means |
| --- | --- | --- |
| **Standard competition** (used here) | 1st, 1st, **3rd**, 4th | how many players finished ahead of you, plus one |
| Dense | 1st, 1st, **2nd**, 3rd | how many different totals finished ahead of you, plus one |

Bozó Placar uses standard competition ranking, the one used in sports: two
gold medals mean no silver, and the next medal is bronze. Tied players
share the place and are listed in seating order; no tie-breaker is
invented. If a game ends on a Bozó de boca (optional rule), that player is
1st and the others are ranked from 2nd on.

## Screenshots

Every screen of the app, retaken from the code by `make screenshots`.

### Setup

Game mode, the optional "Bozó de boca wins on the spot" rule and the players
in turn order (drag, arrows or the up/down buttons to reorder).

| Phone | Phone, dark theme |
| :---: | :---: |
| <img src="docs/screenshots/setup-mobile.png" width="240" alt="Setup screen: game mode and players in turn order"> | <img src="docs/screenshots/setup-mobile-dark.png" width="240" alt="Setup screen in the dark theme"> |

<img src="docs/screenshots/setup-desktop.png" alt="Setup screen on a computer">

### Game

A move in three taps: category, option (the points are shown first),
confirm. In De Boca mode a combination offers a plain and a "de boca"
option.

| Face category | Combination, De Boca | Dark theme |
| :---: | :---: | :---: |
| <img src="docs/screenshots/game-mobile.png" width="240" alt="Game screen on a phone: current player, category F6 and 3 dice selected, confirm button"> | <img src="docs/screenshots/game-mobile-boca.png" width="240" alt="Category F selected in De Boca mode: plain for 20 points or de boca for 25"> | <img src="docs/screenshots/game-mobile-dark.png" width="240" alt="Game screen in the dark theme"> |

On a tablet or computer, the full sheet sits next to the move panel:

<img src="docs/screenshots/game-desktop.png"
  alt="Game screen on a computer: the score sheet with players as rows and the move panel beside it">

<img src="docs/screenshots/game-desktop-dark.png" alt="Game screen on a computer in the dark theme">

### Result

A card per player, with a bar split into face and combination points. Ties
share a place; a Bozó de boca win ranks first whatever the points.
"Compartilhar resultado" sends the ranking as text.

| Result | Dark theme | Tie | Bozó de boca |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/result-mobile.png" width="190" alt="Result screen: a card per player with a bar split into face and combination points"> | <img src="docs/screenshots/result-mobile-dark.png" width="190" alt="Result screen in the dark theme"> | <img src="docs/screenshots/result-tie-mobile.png" width="190" alt="Result with two players tied for first and the next one in third"> | <img src="docs/screenshots/result-instant-mobile.png" width="190" alt="Result of a game won on the spot with a Bozó de boca"> |

On a computer, where there is no share sheet, sharing copies the text:

<img src="docs/screenshots/result-desktop.png" alt="Result screen on a computer, with the message Resultado copiado">

### Rules, saved games, confirmations

| Rules | Saved game | Unreadable save | Discarding a game |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/rules-mobile.png" width="190" alt="Rules screen on a phone"> | <img src="docs/screenshots/resume-mobile.png" width="190" alt="Startup with a saved game: continue it or discard it"> | <img src="docs/screenshots/invalid-save-mobile.png" width="190" alt="Startup with a saved game that could not be read, offering to discard it"> | <img src="docs/screenshots/discard-mobile.png" width="190" alt="Confirmation before discarding the current game, in the dark theme"> |

<img src="docs/screenshots/rules-desktop.png" alt="Rules screen on a computer, with the scoring table">

## Your data stays on the device

There is no server and no account. The current game is saved in the
browser's storage after every move, on that device only: it does not sync
between phones, tablets or computers. Clearing the browser data erases it.

The app makes no network requests of its own after loading: no analytics,
no cookies, no fonts or scripts from other sites.

## Development

Requires Node.js 22 or newer (see `.tool-versions`).

```sh
make install   # npm ci
make dev       # http://localhost:5173/bozo-placar/, also on your local network
make check     # typecheck, lint, tests, build
make preview   # serve the production build as GitHub Pages will
make screenshots  # retake docs/screenshots (needs Chrome or Chromium)
make design    # rebuild design/bozo-placar.figcraft and public/og.png (needs FigCraft)
make help      # every target
```

The game rules live in `src/domain/` as plain TypeScript, independent of
React and fully unit-tested; point values are configured in
`src/domain/rules.ts`. See [AGENTS.md](AGENTS.md) for the architecture,
invariants and design decisions, and [docs/architecture/](docs/architecture/)
for the architecture decision records (ADRs).

Every screen, in both themes, is also in
[design/bozo-placar.figcraft](design/bozo-placar.figcraft), a
FigCraft file rebuilt from the code by `make design`:
its colors are variables made from the app's theme, so it is a starting
point for exploring a design, which then goes back into the code.

`make dev` also listens on your local network (Vite prints the address), so
you can try a change on a phone on the same Wi-Fi.

## Deploying to GitHub Pages

Every push to `main` builds, tests and publishes the site
(`.github/workflows/pages.yml`). Once, after creating the repository:

1. Push the code to `https://github.com/Casara/bozo-placar`.
2. In the repository, open **Settings → Pages** and under **Build and
   deployment → Source** choose **GitHub Actions**.
3. Push to `main` (or run the workflow by hand from the **Actions** tab:
   **Deploy to GitHub Pages → Run workflow**).

Follow the deploy in the **Actions** tab; the published URL appears in the
`deploy` job and under **Settings → Pages**.

The site is served from `/bozo-placar/`. If the repository gets another
name, change `base` in `vite.config.ts`.

## Security

See [SECURITY.md](SECURITY.md) to report a vulnerability privately.

## License

[MIT](LICENSE)
