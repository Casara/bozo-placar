// Takes the screenshots in docs/screenshots from a running preview server
// (make screenshots does it all). Games are built with the real domain
// (Node runs the TypeScript directly) and loaded through localStorage, so
// the pictures always show legal, realistic score sheets.
//
// Env: BASE (default http://localhost:4173/bozo-placar/), CHROME (path to a
// Chrome/Chromium binary), PLAYWRIGHT (module to import playwright-core from).

import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { createGame, play } from '../src/domain/index.ts';

const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright-core');
const BASE = process.env.BASE ?? 'http://localhost:4173/bozo-placar/';
const OUT = fileURLToPath(new URL('../docs/screenshots/', import.meta.url));

const face = (category, dice) => ({ kind: 'face', category, dice });
const combo = (category, firstThrow = false) => ({ kind: 'combo', category, firstThrow });
const burn = (category) => ({ kind: 'burn', category });

// One list per player, in the order they fill their sheet.
const players = ['Rodrigo', 'Marina', 'Lucas', 'Ana'];
const plans = [
  [face('F6', 4), combo('F'), face('F2', 2), combo('S'), face('F5', 3), face('F1', 2), combo('Q'), face('F3', 3), burn('B'), face('F4', 3)],
  [combo('S', true), face('F5', 3), combo('Q'), face('F6', 3), face('F4', 2), combo('F', true), face('F1', 3), face('F3', 2), face('F2', 1), burn('B')],
  [face('F3', 3), burn('B'), combo('F'), face('F4', 4), face('F6', 2), burn('S'), face('F5', 2), burn('Q'), face('F1', 1), face('F2', 3)],
  [combo('Q', true), face('F4', 4), burn('F1'), combo('F'), face('F6', 5), face('F2', 2), combo('S'), face('F5', 4), face('F3', 1), combo('B')],
];

function gameAfter(turns) {
  let game = createGame({ mode: 'boca', players, bozoDeBocaWins: false });
  for (let turn = 0; turn < turns; turn++) {
    game = play(game, plans[turn % players.length][Math.floor(turn / players.length)]);
  }
  return game;
}

const plain = (moves) => moves.map((move) => (move.kind === 'combo' ? { ...move, firstThrow: false } : move));
const playAll = (config, moves) => moves.reduce((game, move) => play(game, move), createGame(config));

// Two players tie for first: Bia and Caio fill their sheets the same way.
const tieGame = playAll(
  { mode: 'normal', players: ['Bia', 'Caio', 'Duda'], bozoDeBocaWins: false },
  Array.from({ length: 30 }, (_, turn) => [plain(plans[0]), plain(plans[0]), plain(plans[2])][turn % 3][Math.floor(turn / 3)]),
);
// "Bozó de boca vence na hora" ends the game in the second round.
const instantGame = playAll({ mode: 'boca', players: ['Ana', 'Bia', 'Caio'], bozoDeBocaWins: true }, [
  face('F6', 5), face('F1', 1), face('F5', 4), combo('Q', true), combo('B', true),
]);

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome' });
await mkdir(OUT, { recursive: true });

const saveOf = (game) => JSON.stringify({ schemaVersion: 1, savedAt: '2026-12-04T21:30:00.000Z', game });

/**
 * One screenshot. `game` is saved before the page loads and opened from the
 * resume screen (`resume: false` stops there); `saved` stores raw text
 * instead. `before` interacts with the page; `full` takes the whole page.
 */
async function shoot(name, { mobile, theme, game, saved, resume = true, before, full = false }) {
  // Animations off (the CSS honors prefers-reduced-motion): otherwise the
  // last-move highlight is caught at a random point of its fade and the
  // pictures differ on every run.
  // A fixed locale and time zone: the resume screen shows when the game was saved.
  const common = { colorScheme: theme, reducedMotion: 'reduce', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' };
  const context = await browser.newContext(
    mobile
      ? { ...common, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true }
      : { ...common, viewport: { width: 1366, height: 820 } },
  );
  // Desktop Chrome on Linux has no share sheet: sharing copies to the clipboard.
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const page = await context.newPage();
  await page.goto(BASE);
  await page.evaluate(
    ([raw, theme]) => {
      localStorage.clear();
      localStorage.setItem('bozo-placar:theme', theme);
      if (raw !== null) localStorage.setItem('bozo-placar:game', raw);
    },
    [saved ?? (game === undefined ? null : saveOf(game)), theme],
  );
  await page.reload();
  if (game !== undefined && resume) await page.getByRole('button', { name: /Continuar partida|Ver resultado/ }).click();
  await before?.(page);
  await page.screenshot({ path: `${OUT}${name}.png`, fullPage: full });
  await context.close();
  console.log(`docs/screenshots/${name}.png`);
}

const pickMove = async (page) => {
  await page.locator('.category-button', { hasText: /^F6/ }).click();
  await page.locator('.option-button', { hasText: '3 dados' }).click();
};
// In De Boca mode a combination offers a plain and a "de boca" option.
const pickBoca = async (page) => {
  await page.locator('.category-button', { hasText: /^F\s*Full/ }).click();
  await page.locator('.option-button', { hasText: 'De boca (1º arremesso)' }).click();
};
const fillPlayers = async (page) => {
  await page.getByLabel('Nome do 1º jogador').fill('Rodrigo');
  await page.getByLabel('Nome do 2º jogador').fill('Marina');
  await page.getByRole('button', { name: 'Adicionar jogador' }).click();
  await page.getByLabel('Nome do 3º jogador').fill('Lucas');
  await page.getByRole('button', { name: 'Adicionar jogador' }).click();
  await page.getByLabel('Nome do 4º jogador').fill('Ana');
  await page.getByText('De Boca', { exact: true }).click();
  await page.evaluate(() => document.activeElement?.blur());
};

// Setup
await shoot('setup-mobile', { mobile: true, theme: 'light', before: fillPlayers });
await shoot('setup-mobile-dark', { mobile: true, theme: 'dark', before: fillPlayers });
await shoot('setup-desktop', { mobile: false, theme: 'light', before: fillPlayers });

// Game
await shoot('game-mobile', { mobile: true, theme: 'light', game: gameAfter(13), before: pickMove });
await shoot('game-mobile-dark', { mobile: true, theme: 'dark', game: gameAfter(13), before: pickMove });
await shoot('game-mobile-boca', { mobile: true, theme: 'light', game: gameAfter(13), before: pickBoca });
await shoot('game-desktop', { mobile: false, theme: 'light', game: gameAfter(13), before: pickMove });
await shoot('game-desktop-dark', { mobile: false, theme: 'dark', game: gameAfter(13), before: pickMove });

// Result
await shoot('result-mobile', { mobile: true, theme: 'light', game: gameAfter(40) });
await shoot('result-mobile-dark', { mobile: true, theme: 'dark', game: gameAfter(40) });
await shoot('result-tie-mobile', { mobile: true, theme: 'light', game: tieGame });
await shoot('result-instant-mobile', { mobile: true, theme: 'light', game: instantGame });
await shoot('result-desktop', {
  mobile: false,
  theme: 'light',
  game: gameAfter(40),
  before: async (page) => {
    await page.getByRole('button', { name: 'Compartilhar resultado' }).click();
    await page.getByText('Resultado copiado').waitFor();
  },
});

// Rules, saved games, dialogs
await shoot('rules-mobile', { mobile: true, theme: 'light', before: (page) => page.getByRole('button', { name: 'Regras' }).click() });
await shoot('rules-desktop', { mobile: false, theme: 'light', before: (page) => page.getByRole('button', { name: 'Regras' }).click() });
await shoot('resume-mobile', { mobile: true, theme: 'light', game: gameAfter(13), resume: false });
await shoot('invalid-save-mobile', { mobile: true, theme: 'light', saved: '{"schemaVersion":1,"game":{"moves":"?"}}' });
await shoot('discard-mobile', {
  mobile: true,
  theme: 'dark',
  game: gameAfter(13),
  before: (page) => page.getByRole('button', { name: 'Descartar' }).click(),
});

await browser.close();
