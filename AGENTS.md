# AGENTS.md

Guidance for AI coding agents working in this repository. `CLAUDE.md`
imports this file (`@AGENTS.md`) rather than duplicating it, so Codex,
Cursor and Claude Code all read the same instructions from one place.
See [README.md](README.md) / [README.pt-BR.md](README.pt-BR.md) for the
user-facing overview, and [docs/especificacao.md](docs/especificacao.md)
for the original requirements (in Portuguese).

## What this is

**Bozó Placar** is a score keeper for in-person games of General Bozó, a
Brazilian dice game: players roll real dice in a cup and use the app instead
of a paper score sheet. It does not roll dice. It is a static PWA (React +
TypeScript + Vite) hosted on GitHub Pages, with no backend: the game lives
in the browser's localStorage and works offline.

The interface, the rules text and all user-facing strings are in Brazilian
Portuguese. Code, comments, commits and this file are in English.

## Commands

```sh
make install     # npm ci
make dev         # dev server at http://localhost:5173/bozo-placar/ (also on the LAN: --host)
make check       # typecheck + lint + test + build: what CI runs
make preview     # build, then serve dist/ under /bozo-placar/ like GitHub Pages
make lint-md     # markdownlint
make icons       # regenerate public/icons/*.png from the SVGs (ImageMagick 7)
make screenshots # retake docs/screenshots from the built site (Chrome/Chromium)
make design      # rebuild design/bozo-placar.figcraft and public/og.png (figcraft-cli)
```

Always finish with `make check`. A wrong `base` path only shows up in the
built site, so check UI work with `make preview` too, not just `make dev`.

## Architecture

```text
src/domain/      game rules: plain TypeScript, no React, no browser APIs
  rules.ts         categories, point values (DEFAULT_RULES), face/combo scoring
  game.ts          Game = config + moves[]; getState, play, undo, rematch
  ranking.ts       final ranking (standard competition ranking, 1-1-3)
src/storage/     localStorage, behind a KeyValueStore interface (testable)
  persistence.ts   save/load/clear the game (validated), last setup
  theme.ts         theme preference (light | dark | system)
  store.ts         KeyValueStore, key prefix, in-memory fallback
src/ui/          React: App (screen flow), screens/, components/, hooks/
src/styles/      theme.css (design tokens per theme), app.css (layout)
```

ESLint enforces the boundaries (`eslint.config.js`): `src/domain` imports
nothing else from `src` and no React; `src/storage` imports no React or UI.
This is the counterpart of `go-arch-lint` in the Go projects.

## Invariants

- **The game is its moves.** `Game` stores only the config and the ordered
  `moves[]`. Turn, round, the score sheet, totals and the end of the game
  are all derived by `getState`. Move `i` belongs to player
  `i % players.length`. Never add stored fields that duplicate derived
  state: undo is `moves.slice(0, -1)` and relies on this.
- **Scoring lives in the domain only.** The UI shows points from
  `movePoints`/`getState` and never computes them. Point values live in
  `DEFAULT_RULES`, and the rules screen reads them from there too.
- **Empty is `null`, burned is `0`.** A burned category ("Queimar jogada")
  is a `burn` move; it scores 0 and counts as filled.
- **Saved games are replayed, not trusted.** `loadGame` rebuilds the game by
  replaying every saved move through `play`, so a corrupt save is reported
  as invalid and the user is offered to discard it. Changing the saved
  shape means bumping `SCHEMA_VERSION`.
- **Storage keys are prefixed** with `bozo-placar:`. On GitHub Pages every
  project site of a user shares the `<user>.github.io` origin and its
  localStorage.
- **The base path `/bozo-placar/` is set once**, in `vite.config.ts`
  (`base`, manifest `start_url`/`scope`, the service worker's navigation
  fallback, and `siteUrl`, the published address used by the link-preview
  tags). `index.html` uses relative URLs and code uses
  `import.meta.env.BASE_URL`; never hard-code `/` paths. Renaming the
  repository means changing `base`.
- **The theme key `bozo-placar:theme`** is read twice: by `src/storage/theme.ts`
  and by the inline script in `index.html` that applies the theme before
  the first paint. Keep them in step.
- **Colors only come from CSS custom properties** in `src/styles/theme.css`
  (`:root` = light, `[data-theme='dark']` = dark). Components never use raw
  colors. Two exceptions, both outside the stylesheet: the inline `<style>`
  in `index.html` copies `--color-bg` of each theme (the background before
  the stylesheet loads), and the manifest in `vite.config.ts` sets the
  brand navy as `theme_color` and `background_color` (Android's launch
  splash; one color for both themes). Change them along with the tokens.

## Decisions (and why)

The larger decisions, with the options weighed and their consequences, are
recorded as ADRs in [docs/architecture/](docs/architecture/):

- [0001](docs/architecture/adr-0001-game-as-list-of-moves.md) a game is its list of moves
- [0002](docs/architecture/adr-0002-no-backend-local-storage.md) no backend: localStorage
- [0003](docs/architecture/adr-0003-sha256-repository.md) the Git repository uses SHA-256
- [0004](docs/architecture/adr-0004-competition-ranking.md) ties: competition ranking (1, 1, 3)
- [0005](docs/architecture/adr-0005-pointer-events-reordering.md) reordering with pointer events

Write a new ADR (next number, same format) for a decision that had real
alternatives or would be costly to reverse; smaller ones stay in the list
below. ADRs are not edited to change a decision: a new one supersedes them.

- **No library beyond React and the build tooling.** Each dev dependency
  has a reason: Vite (build), Vitest (tests, shares Vite's config),
  `vite-plugin-pwa` (generates the service worker and precache list from
  the hashed build output, which a hand-written worker would have to
  track), ESLint + typescript-eslint + react-hooks (lint, boundaries).
  No Redux (one `useState` holds the game), no router (three screens), no
  drag-and-drop library (see below), no component library.
- **TypeScript is pinned to `~6.0`**: typescript-eslint does not yet
  support TypeScript 7. Lift the pin when it does, together with the
  matching `ignore` entry in `.github/dependabot.yml`. `@types/node` majors
  are ignored there too: they follow the Node version in `.tool-versions`.
- **`glob` is overridden under `workbox-build`** (`overrides` in
  `package.json`). `vite-plugin-pwa → workbox-build` asks for `glob` 11,
  which (with its `minimatch`) has moderate advisories that are only fixed
  from `glob` 14.0.6; Dependabot cannot update past the range, and the fix
  npm suggests is a downgrade to `vite-plugin-pwa` 1.x. `workbox-build`
  only calls `globSync`, whose API is the same in `glob` 14, and the
  service worker's precache list was checked to be identical. It is
  build-time code either way: nothing from that chain ships in `dist/`.
  Remove the override once `workbox-build` accepts `glob` 14 or later.
- **Drag-and-drop uses pointer events**, not the HTML5 drag-and-drop API,
  which does not fire on touch screens. The up/down buttons and arrow keys
  on the handle are the accessible alternative.
- **Recording a move is at most 3 taps**: category, option (points already
  shown), confirm. F, S, Q and B need no "which combination" input: the
  category is the combination. In De Boca mode they offer two buttons
  (plain and de boca).
- **Ties share a position** and the next one is skipped (1, 1, 3):
  standard competition ranking, as in sports. The alternative, dense
  ranking (1, 1, 2), was considered and the owner kept competition
  ranking; both READMEs explain the two conventions, since a player may
  expect the other. The rules define no tie-breaker, so none is invented;
  tied players are listed in seating order.
- **"Bozó de boca vence na hora"** is an opt-in house rule (from the printed
  rules), only in De Boca mode. The winner ranks first regardless of
  points; the others are ranked from second place on.
- **"Pedir baixo"** affects how dice are read, not how points are recorded,
  so it is only explained on the rules screen.
- **The app offers its own installation** on the setup screen
  (`useInstallPrompt`): browsers decide by themselves whether to suggest a
  PWA, and Safari never does. Chromium's `beforeinstallprompt` is caught at
  module load (it can fire before React mounts) and its mini-infobar is
  suppressed in favor of the app's button; iOS gets Share → Add to Home
  Screen instructions; nothing shows in standalone mode.
- **Sharing uses the Web Share API** (`navigator.share`), which opens the
  system share sheet on phones, so the app needs no integration with any
  messaging app. Where there is none (most desktop browsers) the text and
  link are copied to the clipboard and a toast says so. Closing the sheet
  is not an error. The result's text is built by `resultShareText`
  (`src/ui/share.ts`, unit-tested) from `ranking`.
- **Screen Wake Lock** keeps the phone awake during a game, where supported.
- **The service worker auto-updates.** A new version may reload the page;
  the game is saved after every move, so only an in-progress selection is
  lost.

## Testing

`src/**/*.test.ts`, run by Vitest in Node (no DOM). The domain and storage
are fully covered by unit tests: scoring, the De Boca bonus, recording,
burning, turns, rounds, undo, end of game, ranking, and recovering (or
rejecting) a saved game. Storage tests use `memoryStore()`, never the real
localStorage.

There are no automated UI tests yet. UI changes are checked by hand (or with
a headless browser) on a phone-width and a desktop-width viewport, in both
themes. Check under `make dev` as well as `make preview`: React's StrictMode
(dev only) mounts every component twice and runs effect cleanups at once,
while the production build only runs them when a screen is left. A broken
cleanup can pass on the first screen it appears in production and crash
only when the user leaves it, so also walk away from each screen
(result → rematch / new setup).

React effects must use a braced body: a shorthand arrow returns its
expression, and React calls anything returned as the cleanup. ESLint
enforces this (`no-restricted-syntax` in `eslint.config.js`) after
`useEffect(() => window.scrollTo(...))` blanked the result screen: the DOM
types say `scrollTo` returns `void`, but current Chrome returns a Promise.

## Screenshots

`docs/screenshots/*.png` are used by both READMEs. They are generated by
`scripts/screenshots.mjs` (`make screenshots`), which builds realistic games
with the real domain, loads them through localStorage and captures the
built site at 390×844 (2×) and 1366×820, with a fixed locale and time zone.

**The READMEs show every screen and state of the app, always current**
(the owner's standing request). After any visible UI change, in the same
change:

- retake the screenshots (`make screenshots`) and look at them;
- a new screen, dialog or state gets its own shot in `screenshots.mjs` and
  a place in both READMEs' screenshot sections, with alt text;
- update `scripts/design.mjs` and run `make design`, so the FigCraft file
  has it too. `playwright-core` is installed on
demand into `.cache/tools` (ignored by git), not added to `package.json`.

## Design

The visual identity follows the printed score sheet
(`public/regras-general-bozo.pdf`): navy headers, red combination columns,
an orange/cream Total. The icon is a die showing five with a red center pip
(`public/favicon.svg`; the maskable variant is `scripts/icons.svg`).

The original requirements asked for the design to be explored in FigCraft.
The first version was designed directly in code; FigCraft came in later,
for the result screen (bars, chosen over a podium) and the link preview.

- **`design/bozo-placar.figcraft`** holds every screen in both themes. It
  is generated, not hand-drawn: `scripts/design.mjs` emits a FigCraft
  script and `make design` runs it headless with `figcraft-cli`. Colors are
  variables made from `theme.css` (collection "Tema", modes Claro and
  Escuro), icons are the paths of `Icons.tsx`, and the games come from the
  real domain. The output is byte-for-byte reproducible.
- **The code is the source of truth.** Explore in FigCraft (a copy of the
  file, or the app through its MCP server), then bring the decision back
  into `theme.css` and the components, and rebuild the file. Edits made in
  the generated file are lost on the next `make design`. FigCraft is never
  a source of game rules.
- After a visible UI change, update `scripts/design.mjs` along with the
  component, run `make design`, and look at the result.
- **`public/og.png`** (the link preview, 1200×630) is exported from the
  file's "Compartilhamento" page by the same run; it uses fixed colors, not
  the theme. `index.html` points `og:image` at it through `%SITE_URL%`,
  which `vite.config.ts` fills in (link previews need absolute URLs).
  `og.png` is left out of the service worker's precache.
- **The FigCraft MCP server** is set up per machine in `.mcp.json`
  (ignored by git): `figcraft-cli mcp --attach 7979`, attached to the app
  started with `figcraft --control 7979`.

## Conventions

- Commits follow Conventional Commits (`feat:`, `fix:`, `docs:`,
  `chore(deps):` ...).
- User-facing documentation is bilingual: `README.md` (English) and
  `README.pt-BR.md` (Portuguese). Change both together.
- `CHANGELOG.md` follows Keep a Changelog.
- `.editorconfig`: 2 spaces, LF, final newline.
