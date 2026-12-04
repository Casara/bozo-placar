# Security Policy

## Supported Versions

Only the version published at <https://casara.github.io/bozo-placar/>
(the latest commit on `main`) is supported.

## Threat model

Bozó Placar is a static site with no backend, no accounts and no network
requests of its own after loading. What there is to be deliberate about:

- **Everything it stores is in the browser's localStorage** (the current
  game, the last players' names, the theme), under keys prefixed with
  `bozo-placar:`. Any page on the same origin can read it: on GitHub Pages
  that origin is `casara.github.io`, shared by every project site of the
  account. Nothing sensitive is stored, and nothing should be.
- **A saved game is untrusted input.** `loadGame` validates its shape and
  replays every move through the game rules before using it; a save that
  fails is reported and offered for discarding, never rendered as is.
- **Player names are user input**, rendered by React as text (never as
  HTML).
- **The service worker** caches only this site's own build output, under
  the `/bozo-placar/` scope.
- **The supply chain** is the build tooling in `package.json` and the
  GitHub Actions in `.github/workflows` (GitHub-owned actions only);
  Dependabot keeps both up to date.

## Reporting a Vulnerability

Please **do not** open a public issue for a security vulnerability.

Use GitHub's private vulnerability reporting instead: go to the
[Security tab](https://github.com/Casara/bozo-placar/security) of this
repository and select "Report a vulnerability." This opens a private
advisory visible only to the maintainers until a fix is ready.

Include, if possible, the affected commit, the steps to reproduce it and
the impact you believe it has.
