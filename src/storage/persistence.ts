import {
  GameError,
  createGame,
  isCategory,
  play,
  type Game,
  type GameConfig,
  type Mode,
  type Move,
} from '../domain/index.ts';
import { KEY_PREFIX, type KeyValueStore } from './store.ts';

export const GAME_KEY = `${KEY_PREFIX}game`;
export const SETUP_KEY = `${KEY_PREFIX}last-setup`;

/**
 * Bumped whenever the saved shape changes. A save from another version is
 * reported as invalid rather than guessed at.
 */
export const SCHEMA_VERSION = 1;

interface SavedGame {
  readonly schemaVersion: number;
  readonly savedAt: string;
  readonly game: Game;
}

export type LoadResult =
  | { readonly status: 'empty' }
  | { readonly status: 'ok'; readonly game: Game; readonly savedAt: Date }
  | { readonly status: 'invalid'; readonly reason: string };

/** Writes the game. Storage failures (quota, disabled storage) are reported, not thrown. */
export function saveGame(store: KeyValueStore, game: Game, now: Date = new Date()): boolean {
  const saved: SavedGame = { schemaVersion: SCHEMA_VERSION, savedAt: now.toISOString(), game };
  try {
    store.setItem(GAME_KEY, JSON.stringify(saved));
    return true;
  } catch {
    return false;
  }
}

export function clearGame(store: KeyValueStore): void {
  try {
    store.removeItem(GAME_KEY);
  } catch {
    // Nothing left to do: the next save overwrites it anyway.
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isMode(value: unknown): value is Mode {
  return value === 'normal' || value === 'boca';
}

function parseConfig(value: unknown): GameConfig | null {
  if (!isRecord(value)) return null;
  const { mode, players, bozoDeBocaWins } = value;
  if (!isMode(mode) || typeof bozoDeBocaWins !== 'boolean') return null;
  if (!Array.isArray(players) || !players.every((p) => typeof p === 'string')) return null;
  return { mode, players: players as string[], bozoDeBocaWins };
}

/** Checks a move's shape only; whether it is legal is the domain's call. */
function parseMove(value: unknown): Move | null {
  if (!isRecord(value) || !isCategory(value.category)) return null;
  switch (value.kind) {
    case 'face':
      return typeof value.dice === 'number'
        ? ({ kind: 'face', category: value.category, dice: value.dice } as Move)
        : null;
    case 'combo':
      return typeof value.firstThrow === 'boolean'
        ? ({ kind: 'combo', category: value.category, firstThrow: value.firstThrow } as Move)
        : null;
    case 'burn':
      return { kind: 'burn', category: value.category };
    default:
      return null;
  }
}

/**
 * Reads the saved game back. The game is rebuilt by replaying every saved
 * move through the domain, so a save that was edited by hand, truncated or
 * written by a buggy version is rejected instead of producing an
 * impossible score sheet.
 */
export function loadGame(store: KeyValueStore): LoadResult {
  let raw: string | null;
  try {
    raw = store.getItem(GAME_KEY);
  } catch {
    return { status: 'empty' };
  }
  if (raw === null) return { status: 'empty' };

  let saved: unknown;
  try {
    saved = JSON.parse(raw);
  } catch {
    return { status: 'invalid', reason: 'Os dados salvos estão corrompidos.' };
  }
  if (!isRecord(saved)) {
    return { status: 'invalid', reason: 'Os dados salvos estão corrompidos.' };
  }
  if (saved.schemaVersion !== SCHEMA_VERSION) {
    return { status: 'invalid', reason: 'A partida salva é de uma versão incompatível do aplicativo.' };
  }

  const game = isRecord(saved.game) ? saved.game : null;
  const config = parseConfig(game?.config);
  const rawMoves = game?.moves;
  if (config === null || !Array.isArray(rawMoves)) {
    return { status: 'invalid', reason: 'Os dados salvos estão incompletos.' };
  }
  const moves = rawMoves.map(parseMove);
  if (moves.some((move) => move === null)) {
    return { status: 'invalid', reason: 'Os dados salvos têm uma jogada inválida.' };
  }

  try {
    const rebuilt = (moves as Move[]).reduce(
      (current, move) => play(current, move),
      createGame(config),
    );
    const savedAt = new Date(typeof saved.savedAt === 'string' ? saved.savedAt : Number.NaN);
    return { status: 'ok', game: rebuilt, savedAt };
  } catch (error) {
    if (error instanceof GameError) {
      return { status: 'invalid', reason: `A partida salva não segue as regras: ${error.message}` };
    }
    throw error;
  }
}

/** What the setup screen remembers between games: last players and mode. */
export interface LastSetup {
  readonly mode: Mode;
  readonly players: readonly string[];
  readonly bozoDeBocaWins: boolean;
}

export function saveLastSetup(store: KeyValueStore, setup: LastSetup): void {
  try {
    store.setItem(SETUP_KEY, JSON.stringify(setup));
  } catch {
    // A convenience only: losing it costs retyping names.
  }
}

export function loadLastSetup(store: KeyValueStore): LastSetup | null {
  try {
    const raw = store.getItem(SETUP_KEY);
    return raw === null ? null : parseConfig(JSON.parse(raw));
  } catch {
    return null;
  }
}
