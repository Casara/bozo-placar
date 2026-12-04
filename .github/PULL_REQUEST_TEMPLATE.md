<!-- markdownlint-disable-next-line MD041 -- GitHub PR templates aren't rendered as a titled page, no H1 needed. -->
## What and why

<!-- What changes, and the motivation - link an issue if there is one. -->

## Checklist

- [ ] `make check` passes locally (typecheck + lint + tests + build).
- [ ] `make lint-md` passes, if any Markdown file changed.
- [ ] A scoring or turn rule changed? It has a test in `src/domain/`, and the
      rules screen (`RulesDialog.tsx`) still says the same thing.
- [ ] The saved-game shape changed? `SCHEMA_VERSION` was bumped in
      `src/storage/persistence.ts`.
- [ ] Checked on a narrow (phone) and a wide screen, light and dark theme.
- [ ] `README.md` / `README.pt-BR.md` / `AGENTS.md` / `CHANGELOG.md` updated
      if behavior changed.
- [ ] Commit messages follow Conventional Commits.
