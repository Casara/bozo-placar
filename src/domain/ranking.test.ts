import { describe, expect, it } from 'vitest';

import { createGame, play, type Game, type GameConfig, type Move } from './game.ts';
import { ranking } from './ranking.ts';

/**
 * Plays round one with the given moves (one per player, in order); the
 * ranking only depends on totals, so a full game is not needed.
 */
function afterRound(config: GameConfig, moves: Move[]): Game {
  return moves.reduce((game, move) => play(game, move), createGame(config));
}

const face = (dice: number): Move => ({ kind: 'face', category: 'F6', dice });
const four: GameConfig = { mode: 'normal', players: ['Ana', 'Bia', 'Caio', 'Duda'], bozoDeBocaWins: false };

describe('ranking', () => {
  it('orders players by total, highest first', () => {
    const result = ranking(afterRound(four, [face(1), face(4), face(2), face(3)]));
    expect(result.map((e) => [e.position, e.name, e.total])).toEqual([
      [1, 'Bia', 24],
      [2, 'Duda', 18],
      [3, 'Caio', 12],
      [4, 'Ana', 6],
    ]);
  });

  it('puts tied players in the same position and skips the next (1, 1, 3)', () => {
    const result = ranking(afterRound(four, [face(2), face(4), face(4), face(1)]));
    expect(result.map((e) => [e.position, e.name])).toEqual([
      [1, 'Bia'],
      [1, 'Caio'],
      [3, 'Ana'],
      [4, 'Duda'],
    ]);
  });

  it('keeps seating order among tied players instead of inventing a tie-breaker', () => {
    const result = ranking(afterRound(four, [face(3), face(3), face(3), face(3)]));
    expect(result.map((e) => [e.position, e.name])).toEqual([
      [1, 'Ana'],
      [1, 'Bia'],
      [1, 'Caio'],
      [1, 'Duda'],
    ]);
  });

  it('puts the Bozó de boca winner first regardless of points', () => {
    const config: GameConfig = { mode: 'boca', players: ['Ana', 'Bia', 'Caio'], bozoDeBocaWins: true };
    let game = afterRound(config, [face(5), face(1), face(2)]);
    game = play(game, { kind: 'combo', category: 'Q', firstThrow: false });
    game = play(game, { kind: 'combo', category: 'B', firstThrow: true });
    // Ana has more points (30 + 40 = 70) than Bia (6 + 55 = 61), but Bia's
    // Bozó de boca ended the game.

    const result = ranking(game);
    expect(result.map((e) => [e.position, e.name, e.total, e.instantWin])).toEqual([
      [1, 'Bia', 61, true],
      [2, 'Ana', 70, false],
      [3, 'Caio', 12, false],
    ]);
  });

  it('splits each total into faces and combinations and counts burned categories', () => {
    const config: GameConfig = { mode: 'boca', players: ['Ana', 'Bia'], bozoDeBocaWins: false };
    let game = afterRound(config, [face(3), { kind: 'combo', category: 'S', firstThrow: true }]);
    game = play(game, { kind: 'burn', category: 'B' });
    game = play(game, { kind: 'face', category: 'F2', dice: 2 });

    const result = ranking(game);
    expect(result.map((e) => [e.name, e.total, e.faces, e.combinations, e.burned])).toEqual([
      ['Bia', 39, 4, 35, 0],
      ['Ana', 18, 18, 0, 1],
    ]);
  });
});
