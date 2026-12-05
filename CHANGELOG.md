# Changelog

All notable changes to this project are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
the versioning follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- The result screen shows a card per player with a bar split into face
  and combination points, and the number of burned categories.
- The Android launch splash is the brand navy instead of the light
  theme's cream, which flashed before the app in the dark theme.
- The page background matches the theme from the first frame, before the
  stylesheet arrives (it was briefly white).
- The rules screen and the READMEs explain how places are numbered after a
  tie (1st, 1st, 3rd: standard competition ranking) and how that differs
  from dense ranking (1st, 1st, 2nd).

### Added

- A footer with the author and the license, linking to the source code.
- A share button in the header sends the app's link, and "Compartilhar
  resultado" on the result screen sends the final ranking as text, through
  the system share sheet (WhatsApp, Telegram, e-mail...). Where there is
  none, the text is copied and the app says so.
- A link preview image: sharing the address in WhatsApp, Telegram or a
  social network shows the app's name, a score sheet and what it offers.
- `design/bozo-placar.figcraft`, every screen in both themes, rebuilt from
  the code by `make design`.
- The READMEs show every screen: setup, game (face and De Boca moves),
  result (with a tie and a Bozó de boca win), rules, a saved game, an
  unreadable save and the discard confirmation, in both themes, on a phone
  and a computer.
- The setup screen offers to install the app: a button that opens the
  browser's install dialog where it supports one (Chrome, Edge), and
  instructions on iPhone and iPad, where Safari never asks. Hidden once
  installed.

### Fixed

- The rules dialog showed a second scrollbar around its content: the
  dialog's border made it 2px shorter than what it held.

### Security

- `glob` 14 under `workbox-build`, through an npm override, so the build
  no longer pulls the `glob` 11 and `minimatch` 10 with moderate
  advisories. Build-time only: nothing from them reached the site.

## [0.1.0] - 2026-12-04

Initial version.

### Added

- Game rules as a framework-free domain (`src/domain`): face and
  combination scoring from one rules configuration, the De Boca bonus,
  burning a category, turn and round control, multi-level undo, end of
  game, and the final ranking with shared positions for ties.
- Optional house rule "Bozó de boca vence na hora" (De Boca mode only).
- Setup screen: Normal or De Boca mode, two to twelve players, reordering
  by drag-and-drop (touch included), buttons or arrow keys; remembers the
  last players.
- Game screen: current player, round and progress, a move panel that
  records a move in at most three taps, the score sheet (transposed on
  phones), feedback after every move.
- Result screen: ranking, full sheet, rematch, new setup, undo.
- Rules screen with the point values the app uses, and the printable rules
  and score sheet (PDF).
- Automatic saving in localStorage after every move, with validation on
  load; continue or discard a saved game.
- Light, dark and system themes, applied before the first paint.
- PWA: installable, offline after the first visit, screen kept awake
  during a game.
- CI (typecheck, lint, tests, build, Markdown) and GitHub Pages deployment.
- A lint rule that rejects React effects written as shorthand arrows,
  whose returned value React would call as the cleanup.
- Screenshots in the READMEs, and `make screenshots` to retake them.
- `SECURITY.md`, with the threat model and private vulnerability reporting.
- `make dev` also listens on the local network, to test on a phone.

[Unreleased]: https://github.com/Casara/bozo-placar/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/Casara/bozo-placar/releases/tag/v0.1.0
