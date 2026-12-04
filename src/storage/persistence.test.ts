import { describe, expect, it } from 'vitest';

import { createGame, getState, play, undo, type Game } from '../domain/index.ts';
import {
  GAME_KEY,
  SCHEMA_VERSION,
  clearGame,
  loadGame,
  loadLastSetup,
  saveGame,
  saveLastSetup,
} from './persistence.ts';
import { memoryStore, type KeyValueStore } from './store.ts';
import { THEME_KEY, loadThemePreference, resolveTheme, saveThemePreference } from './theme.ts';

function sampleGame(): Game {
  let game = createGame({ mode: 'boca', players: ['Ana', 'Bia'], bozoDeBocaWins: true });
  game = play(game, { kind: 'face', category: 'F4', dice: 3 });
  game = play(game, { kind: 'combo', category: 'Q', firstThrow: true });
  game = play(game, { kind: 'burn', category: 'B' });
  return game;
}

function storeWith(saved: unknown): KeyValueStore {
  return memoryStore({ [GAME_KEY]: JSON.stringify(saved) });
}

describe('saving and recovering a game', () => {
  it('reports an empty store', () => {
    expect(loadGame(memoryStore())).toEqual({ status: 'empty' });
  });

  it('recovers the exact game that was saved', () => {
    const store = memoryStore();
    const game = sampleGame();
    const now = new Date('2026-12-03T20:00:00Z');
    expect(saveGame(store, game, now)).toBe(true);

    const loaded = loadGame(store);
    expect(loaded.status).toBe('ok');
    if (loaded.status !== 'ok') return;
    expect(loaded.game).toEqual(game);
    expect(loaded.savedAt).toEqual(now);
    // Mode, players, scores, filled cells, round and turn all come back.
    const state = getState(loaded.game);
    expect(loaded.game.config.mode).toBe('boca');
    expect(loaded.game.config.players).toEqual(['Ana', 'Bia']);
    expect(state.sheet[0]).toMatchObject({ F4: 12, B: 0, F1: null });
    expect(state.sheet[1]).toMatchObject({ Q: 45 });
    expect(state.round).toBe(2);
    expect(state.currentPlayer).toBe(1);
  });

  it('keeps enough history to undo after reloading', () => {
    const store = memoryStore();
    saveGame(store, sampleGame());
    const loaded = loadGame(store);
    if (loaded.status !== 'ok') throw new Error('expected a saved game');
    const state = getState(undo(loaded.game));
    expect(state.sheet[0]?.B).toBeNull();
    expect(state.currentPlayer).toBe(0);
  });

  it('removes the saved game on discard', () => {
    const store = memoryStore();
    saveGame(store, sampleGame());
    clearGame(store);
    expect(loadGame(store)).toEqual({ status: 'empty' });
  });

  it('rejects data that is not JSON', () => {
    expect(loadGame(memoryStore({ [GAME_KEY]: '{not json' })).status).toBe('invalid');
  });

  it('rejects a save from another schema version', () => {
    const store = storeWith({ schemaVersion: SCHEMA_VERSION + 1, savedAt: '', game: sampleGame() });
    const loaded = loadGame(store);
    expect(loaded.status).toBe('invalid');
    if (loaded.status === 'invalid') expect(loaded.reason).toMatch(/versão/);
  });

  it('rejects incomplete or malformed data', () => {
    const good = sampleGame();
    const broken: unknown[] = [
      null,
      [],
      { schemaVersion: SCHEMA_VERSION },
      { schemaVersion: SCHEMA_VERSION, game: { config: good.config } },
      { schemaVersion: SCHEMA_VERSION, game: { ...good, config: { ...good.config, mode: 'turbo' } } },
      { schemaVersion: SCHEMA_VERSION, game: { ...good, moves: [{ kind: 'face', category: 'F9', dice: 1 }] } },
      { schemaVersion: SCHEMA_VERSION, game: { ...good, moves: [{ kind: 'combo', category: 'Q' }] } },
    ];
    for (const saved of broken) {
      expect(loadGame(storeWith(saved)).status).toBe('invalid');
    }
  });

  it('rejects a save whose moves break the rules', () => {
    const good = sampleGame();
    const twice = { kind: 'burn', category: 'F1' };
    const store = storeWith({
      schemaVersion: SCHEMA_VERSION,
      savedAt: '',
      // Ana fills F1 twice: rounds 1 and 2.
      game: { ...good, moves: [twice, twice, twice] },
    });
    const loaded = loadGame(store);
    expect(loaded.status).toBe('invalid');
    if (loaded.status === 'invalid') expect(loaded.reason).toMatch(/regras/);
  });

  it('reports a failing store instead of throwing', () => {
    const failing: KeyValueStore = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {
        throw new Error('denied');
      },
    };
    expect(saveGame(failing, sampleGame())).toBe(false);
    expect(loadGame(failing)).toEqual({ status: 'empty' });
    expect(() => clearGame(failing)).not.toThrow();
  });
});

describe('last setup', () => {
  it('remembers players and mode for the next game', () => {
    const store = memoryStore();
    expect(loadLastSetup(store)).toBeNull();
    const setup = { mode: 'boca' as const, players: ['Ana', 'Bia', 'Caio'], bozoDeBocaWins: false };
    saveLastSetup(store, setup);
    expect(loadLastSetup(store)).toEqual(setup);
  });
});

describe('theme preference', () => {
  it('defaults to following the system', () => {
    expect(loadThemePreference(memoryStore())).toBe('system');
    expect(loadThemePreference(memoryStore({ [THEME_KEY]: 'purple' }))).toBe('system');
  });

  it('is kept across sessions', () => {
    const store = memoryStore();
    saveThemePreference(store, 'dark');
    expect(loadThemePreference(store)).toBe('dark');
  });

  it('resolves "system" from the OS and falls back to light', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
});
