# Thin wrappers over the npm scripts, so the commands match the other
# projects (make test, make lint, make check) and CI runs exactly what
# contributors run locally.

# Dev tools not in package.json: they lint the docs and take the docs'
# screenshots, not build or test the app.
MARKDOWNLINT := markdownlint-cli2@0.23.2
PLAYWRIGHT   := playwright-core@1.65.2
# Installed on demand, outside node_modules, so `npm ci` never pulls it.
TOOLS_DIR    := .cache/tools
CHROME       ?= $(shell command -v google-chrome || command -v chromium || command -v chromium-browser)

.PHONY: help install dev build preview typecheck lint lint-md test test-watch check icons screenshots clean

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-12s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies exactly as locked (npm ci)
	@npm ci

dev: ## Start the dev server (http://localhost:5173/bozo-placar/, also on the local network)
	@npm run dev

build: ## Type-check and build the production site into dist/
	@npm run build

preview: build ## Serve dist/ under /bozo-placar/, as GitHub Pages will (http://localhost:4173/bozo-placar/)
	@npm run preview

typecheck: ## Type-check without building
	@npm run typecheck

lint: ## Lint the code (ESLint, including the architecture boundaries)
	@npm run lint

lint-md: ## Lint Markdown files (markdownlint-cli2)
	@npx --yes $(MARKDOWNLINT) "**/*.md" "#node_modules" "#.cache" "#NOTES.md" "#TEMP.md" "#docs/especificacao.md"

test: ## Run the tests once
	@npm test

test-watch: ## Run the tests in watch mode
	@npm run test:watch

check: typecheck lint test build ## Everything CI checks, except Markdown

icons: ## Regenerate the PWA PNG icons from the SVGs (needs ImageMagick 7)
	@./scripts/gen-icons.sh

screenshots: build ## Retake docs/screenshots (needs Chrome or Chromium; override with CHROME=...)
	@test -n "$(CHROME)" || { echo "Chrome/Chromium not found: make screenshots CHROME=/path/to/chrome" >&2; exit 1; }
	@test -d $(TOOLS_DIR)/node_modules/playwright-core || npm install --silent --no-save --no-package-lock --prefix $(TOOLS_DIR) $(PLAYWRIGHT)
	@npx vite preview --port 4173 --strictPort > /dev/null 2>&1 & pid=$$!; \
		trap 'kill $$pid' EXIT; sleep 2; \
		CHROME="$(CHROME)" PLAYWRIGHT="$(CURDIR)/$(TOOLS_DIR)/node_modules/playwright-core/index.mjs" \
		BASE=http://localhost:4173/bozo-placar/ node scripts/screenshots.mjs

clean: ## Remove build output
	@rm -rf dist dev-dist node_modules/.tmp
