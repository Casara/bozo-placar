import { describe, expect, it } from 'vitest';

import { createGame, play, type Game, type GameConfig, type Move } from '../domain/index.ts';
import { resultShareText } from './share.ts';

const playAll = (config: GameConfig, moves: Move[]): Game =>
  moves.reduce((game, move) => play(game, move), createGame(config));
const face = (dice: number): Move => ({ kind: 'face', category: 'F6', dice });

describe('resultShareText', () => {
  it('lists the ranking under the mode and the winner', () => {
    const game = playAll({ mode: 'normal', players: ['Ana', 'Bia', 'Caio'], bozoDeBocaWins: false }, [face(1), face(4), face(2)]);
    const [title, ...lines] = resultShareText(game).split('\n');
    expect(title).toMatch(/^Bozó Placar · Normal · /);
    expect(lines).toEqual(['Bia venceu!', '1º Bia: 24 pts', '2º Caio: 12 pts', '3º Ana: 6 pts']);
  });

  it('marks tied players and names them all in the headline', () => {
    const game = playAll({ mode: 'normal', players: ['Ana', 'Bia', 'Caio'], bozoDeBocaWins: false }, [face(4), face(4), face(1)]);
    expect(resultShareText(game).split('\n').slice(1)).toEqual([
      'Empate: Ana e Bia',
      '1º Ana: 24 pts (empate)',
      '1º Bia: 24 pts (empate)',
      '3º Caio: 6 pts',
    ]);
  });

  it('tells a Bozó de boca win apart', () => {
    const game = playAll({ mode: 'boca', players: ['Ana', 'Bia'], bozoDeBocaWins: true }, [
      face(5),
      { kind: 'combo', category: 'B', firstThrow: true },
    ]);
    expect(resultShareText(game).split('\n')).toEqual([
      'Bozó Placar · De Boca · rodada 1',
      'Bia venceu com Bozó de boca!',
      '1º Bia: 55 pts (Bozó de boca)',
      '2º Ana: 30 pts',
    ]);
  });
});
