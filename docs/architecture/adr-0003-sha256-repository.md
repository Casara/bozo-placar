# ADR 0003 — The Git repository uses SHA-256 object names

* **Status:** accepted
* **Date:** 2026-12-04
* **Applies to:** the Git repository itself, local clones and every tool that reads it

## Context

The GitHub repository (`Casara/bozo-placar`) was created with **SHA-256** as its
object format. The local repository had been created with Git's default,
**SHA-1**, like every other repository of the project's owner. A SHA-1 and a
SHA-256 repository cannot exchange objects, so the first push failed:

```text
fatal: the receiving end does not support this repository's hash algorithm
```

`git ls-remote` with `GIT_TRACE_PACKET=1` confirmed the server advertising
`object-format=sha256` for this repository (and `sha1` for the owner's other
ones). Nothing had been pushed yet, and the local history was a single commit.

## Options

1. **Recreate the GitHub repository with SHA-1** and push the existing history:
   the format used by the owner's other repositories and the one most tools
   have been built and tested against, at the cost of redoing the repository
   settings already made (GitHub Pages source, security options).
2. **Recreate the local repository with SHA-256** (`git init
   --object-format=sha256`) and commit the same tree again: no change on
   GitHub, with some uncertainty about tool support for SHA-256 repositories.

## Decision

Option 2, chosen by the owner. The local repository was re-initialized with
`--object-format=sha256`, the single commit was recreated with the same tree,
message and author, and pushed.

## Consequences

* **Checked after the change:** the push, the CI workflow
  (`actions/checkout`, `actions/setup-node`, `npm ci`), the GitHub Pages
  deployment (`configure-pages`, `upload-pages-artifact`, `deploy-pages`) and
  Dependabot's version-update runs all succeeded on this repository.
* **Not yet checked:** any tool not listed above. Third-party Git clients, IDE
  integrations, hosting mirrors or code-analysis services may lack SHA-256
  support. If one fails, check its SHA-256 support before debugging anything
  else.
* **Clones need a Git with SHA-256 support.** The repository was created with
  Git 2.53; older Git versions may refuse it.
* **Commit hashes are 64 hex characters.** Tools and habits that assume
  40-character SHA-1 hashes (some scripts, regular expressions) may need
  adjusting; short hashes (`git log --oneline`) look as usual.
* **This is hard to reverse.** Moving back to SHA-1 would change every commit
  hash: a history rewrite and a new repository, so every clone and every link
  to a commit would break. Decide early if it is ever needed.
