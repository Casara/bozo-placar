/**
 * A game is its configuration plus the ordered list of moves made so far.
 * Nothing else is stored: whose turn it is, the round, every cell of the
 * score sheet, the totals and whether the game is over are all derived
 * from the moves (see getState). That keeps the saved state impossible to
 * get out of step with itself, and makes undo just "drop the last move".
 *
 * Move i always belongs to player i % players.length, because every player
 * makes exactly one move per round, in the fixed seating order.
 */

import {
  CATEGORIES,
  DEFAULT_RULES,
  DICE_COUNT,
  ROUNDS,
  comboPoints,
  facePoints,
  isComboCategory,
  isFaceCategory,
  type Category,
  type ComboCategory,
  type FaceCategory,
  type Mode,
  type Rules,
} from './rules.ts';

export const MIN_PLAYERS = 2;

export interface GameConfig {
  readonly mode: Mode;
  /** Player names, in turn order. */
  readonly players: readonly string[];
  /**
   * House rule: in De Boca mode, a Bozó on the first throw wins the game on
   * the spot. Always false in Normal mode.
   */
  readonly bozoDeBocaWins: boolean;
}

/** Scored a face category with `dice` dice (1 to 5) showing that face. */
export interface FaceMove {
  readonly kind: 'face';
  readonly category: FaceCategory;
  readonly dice: number;
}

/** Scored a combination; `firstThrow` only counts in De Boca mode. */
export interface ComboMove {
  readonly kind: 'combo';
  readonly category: ComboCategory;
  readonly firstThrow: boolean;
}

/** "Queimar jogada": filled a category with zero. */
export interface BurnMove {
  readonly kind: 'burn';
  readonly category: Category;
}

export type Move = FaceMove | ComboMove | BurnMove;

export interface Game {
  readonly config: GameConfig;
  readonly moves: readonly Move[];
}

/** One player's row of the score sheet: null = still empty, 0 = burned. */
export type ScoreRow = Readonly<Record<Category, number | null>>;

export type GameStatus = 'playing' | 'finished';

export interface PlayedMove {
  readonly player: number;
  readonly round: number;
  readonly move: Move;
  readonly points: number;
}

export interface GameState {
  readonly status: GameStatus;
  /** 1-based round being played; the last round played once finished. */
  readonly round: number;
  /** How many players already played in the current round. */
  readonly playedInRound: number;
  /** Index of the player whose turn it is; null once the game is over. */
  readonly currentPlayer: number | null;
  /** Index of the player after the current one; null on the very last turn. */
  readonly nextPlayer: number | null;
  readonly sheet: readonly ScoreRow[];
  readonly totals: readonly number[];
  /** Set when the game ended early on a Bozó de boca (house rule). */
  readonly instantWinner: number | null;
  readonly lastMove: PlayedMove | null;
}

export class GameError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GameError';
  }
}

export function createGame(config: GameConfig): Game {
  const players = config.players.map((name) => name.trim());
  if (players.length < MIN_PLAYERS) {
    throw new GameError(`A partida precisa de pelo menos ${MIN_PLAYERS} jogadores.`);
  }
  if (players.some((name) => name === '')) {
    throw new GameError('Todo jogador precisa de um nome.');
  }
  return {
    config: {
      mode: config.mode,
      players,
      bozoDeBocaWins: config.mode === 'boca' && config.bozoDeBocaWins,
    },
    moves: [],
  };
}

/** Points a move is worth, given the game mode. */
export function movePoints(move: Move, mode: Mode, rules: Rules = DEFAULT_RULES): number {
  switch (move.kind) {
    case 'face':
      return facePoints(move.category, move.dice);
    case 'combo':
      return comboPoints(move.category, mode, move.firstThrow, rules);
    case 'burn':
      return 0;
  }
}

function emptyRow(): Record<Category, number | null> {
  return Object.fromEntries(CATEGORIES.map((category) => [category, null])) as Record<
    Category,
    number | null
  >;
}

function isBozoDeBoca(config: GameConfig, move: Move): boolean {
  return (
    config.bozoDeBocaWins &&
    config.mode === 'boca' &&
    move.kind === 'combo' &&
    move.category === 'B' &&
    move.firstThrow
  );
}

export function getState(game: Game, rules: Rules = DEFAULT_RULES): GameState {
  const { config, moves } = game;
  const playerCount = config.players.length;
  const sheet = config.players.map(emptyRow);
  const totals = config.players.map(() => 0);
  let instantWinner: number | null = null;
  let lastMove: PlayedMove | null = null;

  moves.forEach((move, index) => {
    const player = index % playerCount;
    const points = movePoints(move, config.mode, rules);
    const row = sheet[player];
    if (row === undefined) return;
    row[move.category] = points;
    totals[player] = (totals[player] ?? 0) + points;
    lastMove = { player, round: Math.floor(index / playerCount) + 1, move, points };
    if (isBozoDeBoca(config, move)) instantWinner = player;
  });

  const totalTurns = ROUNDS * playerCount;
  const finished = moves.length >= totalTurns || instantWinner !== null;
  const turn = moves.length;

  if (finished) {
    const lastIndex = Math.max(turn - 1, 0);
    return {
      status: 'finished',
      round: Math.floor(lastIndex / playerCount) + 1,
      playedInRound: (lastIndex % playerCount) + 1,
      currentPlayer: null,
      nextPlayer: null,
      sheet,
      totals,
      instantWinner,
      lastMove,
    };
  }

  return {
    status: 'playing',
    round: Math.floor(turn / playerCount) + 1,
    playedInRound: turn % playerCount,
    currentPlayer: turn % playerCount,
    nextPlayer: turn + 1 < totalTurns ? (turn + 1) % playerCount : null,
    sheet,
    totals,
    instantWinner,
    lastMove,
  };
}

/** Categories the given player can still fill (default: the current player). */
export function availableCategories(game: Game, player?: number): Category[] {
  const state = getState(game);
  const who = player ?? state.currentPlayer;
  if (who === null) return [];
  const row = state.sheet[who];
  if (row === undefined) return [];
  return CATEGORIES.filter((category) => row[category] === null);
}

function validateMove(game: Game, state: GameState, move: Move): void {
  if (state.status === 'finished' || state.currentPlayer === null) {
    throw new GameError('A partida já terminou.');
  }
  const row = state.sheet[state.currentPlayer];
  if (row === undefined || row[move.category] !== null) {
    throw new GameError(`A casa ${move.category} já foi preenchida.`);
  }
  switch (move.kind) {
    case 'face':
      if (!isFaceCategory(move.category)) {
        throw new GameError(`${move.category} não é uma casa de face.`);
      }
      if (!Number.isInteger(move.dice) || move.dice < 1 || move.dice > DICE_COUNT) {
        throw new GameError(
          `A quantidade de dados deve ser de 1 a ${DICE_COUNT}; para zero, queime a jogada.`,
        );
      }
      return;
    case 'combo':
      if (!isComboCategory(move.category)) {
        throw new GameError(`${move.category} não é uma combinação.`);
      }
      if (move.firstThrow && game.config.mode !== 'boca') {
        throw new GameError('Jogada de boca só vale no modo De Boca.');
      }
      return;
    case 'burn':
      return;
  }
}

/** Records the current player's move and passes the turn. Never mutates `game`. */
export function play(game: Game, move: Move, rules: Rules = DEFAULT_RULES): Game {
  validateMove(game, getState(game, rules), move);
  return { ...game, moves: [...game.moves, move] };
}

export function canUndo(game: Game): boolean {
  return game.moves.length > 0;
}

/**
 * Takes back the last move: its cell is empty again and the turn goes back
 * to whoever made it, in the round it was made in.
 */
export function undo(game: Game): Game {
  if (!canUndo(game)) {
    throw new GameError('Não há jogada para desfazer.');
  }
  return { ...game, moves: game.moves.slice(0, -1) };
}

/** A new game with the same players and mode: "revanche". */
export function rematch(game: Game): Game {
  return createGame(game.config);
}
