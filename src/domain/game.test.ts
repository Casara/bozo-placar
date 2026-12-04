import { describe, expect, it } from 'vitest';

import {
  GameError,
  availableCategories,
  canUndo,
  createGame,
  getState,
  play,
  rematch,
  undo,
  type Game,
  type GameConfig,
  type Move,
} from './game.ts';
import { CATEGORIES, type Category } from './rules.ts';

const normal: GameConfig = { mode: 'normal', players: ['Ana', 'Bia', 'Caio'], bozoDeBocaWins: false };
const boca: GameConfig = { mode: 'boca', players: ['Ana', 'Bia'], bozoDeBocaWins: false };

function burn(category: Category): Move {
  return { kind: 'burn', category };
}

function playAll(game: Game, moves: Move[]): Game {
  return moves.reduce((g, move) => play(g, move), game);
}

/** Every player burns the categories in sheet order: a complete game. */
function fullGame(config: GameConfig): Game {
  let game = createGame(config);
  for (const category of CATEGORIES) {
    for (let p = 0; p < config.players.length; p++) game = play(game, burn(category));
  }
  return game;
}

describe('createGame', () => {
  it('starts with an empty sheet, round 1, first player', () => {
    const state = getState(createGame(normal));
    expect(state.status).toBe('playing');
    expect(state.round).toBe(1);
    expect(state.currentPlayer).toBe(0);
    expect(state.nextPlayer).toBe(1);
    expect(state.totals).toEqual([0, 0, 0]);
    expect(state.sheet[0]?.F4).toBeNull();
  });

  it('needs at least two players', () => {
    expect(() => createGame({ ...normal, players: ['Ana'] })).toThrow(GameError);
  });

  it('needs a name for every player and trims them', () => {
    expect(() => createGame({ ...normal, players: ['Ana', '  '] })).toThrow(GameError);
    expect(createGame({ ...normal, players: [' Ana ', 'Bia'] }).config.players).toEqual(['Ana', 'Bia']);
  });

  it('ignores the Bozó de boca house rule outside De Boca mode', () => {
    expect(createGame({ ...normal, bozoDeBocaWins: true }).config.bozoDeBocaWins).toBe(false);
    expect(createGame({ ...boca, bozoDeBocaWins: true }).config.bozoDeBocaWins).toBe(true);
  });
});

describe('recording categories', () => {
  it('scores a face category from the number of dice', () => {
    const game = play(createGame(normal), { kind: 'face', category: 'F4', dice: 3 });
    const state = getState(game);
    expect(state.sheet[0]?.F4).toBe(12);
    expect(state.totals[0]).toBe(12);
  });

  it('scores combinations with their fixed points', () => {
    const game = playAll(createGame(normal), [
      { kind: 'combo', category: 'F', firstThrow: false },
      { kind: 'combo', category: 'S', firstThrow: false },
      { kind: 'combo', category: 'B', firstThrow: false },
    ]);
    expect(getState(game).totals).toEqual([20, 30, 50]);
  });

  it('adds the De Boca bonus only on the first throw, in De Boca mode', () => {
    const game = playAll(createGame(boca), [
      { kind: 'combo', category: 'Q', firstThrow: true },
      { kind: 'combo', category: 'Q', firstThrow: false },
    ]);
    expect(getState(game).totals).toEqual([45, 40]);
  });

  it('refuses a first-throw combination in Normal mode', () => {
    expect(() => play(createGame(normal), { kind: 'combo', category: 'Q', firstThrow: true })).toThrow(
      /De Boca/,
    );
  });

  it('refuses dice counts outside 1..5', () => {
    const game = createGame(normal);
    for (const dice of [0, 6, -1, 2.5]) {
      expect(() => play(game, { kind: 'face', category: 'F2', dice })).toThrow(GameError);
    }
  });

  it('refuses a move whose kind does not match the category', () => {
    const game = createGame(normal);
    expect(() => play(game, { kind: 'face', category: 'Q' as 'F1', dice: 2 })).toThrow(GameError);
    expect(() => play(game, { kind: 'combo', category: 'F3' as 'F', firstThrow: false })).toThrow(
      GameError,
    );
  });

  it('never lets a player fill the same category twice', () => {
    const game = playAll(createGame(boca), [burn('F1'), burn('F2')]);
    expect(() => play(game, { kind: 'face', category: 'F1', dice: 2 })).toThrow(/já foi preenchida/);
    expect(availableCategories(game, 0)).not.toContain('F1');
    // Another player's filled cell does not block this one.
    expect(availableCategories(game, 0)).toContain('F2');
  });

  it('does not mutate the game it is given', () => {
    const game = createGame(normal);
    play(game, burn('F1'));
    expect(game.moves).toEqual([]);
  });
});

describe('burning a move', () => {
  it('fills the category with zero, unlike an empty category (null)', () => {
    const state = getState(play(createGame(normal), burn('B')));
    expect(state.sheet[0]?.B).toBe(0);
    expect(state.sheet[0]?.Q).toBeNull();
    expect(state.totals[0]).toBe(0);
  });

  it('makes the burned category unavailable', () => {
    const game = play(createGame(normal), burn('B'));
    expect(availableCategories(game, 0)).not.toContain('B');
    expect(availableCategories(game, 0)).toHaveLength(9);
  });

  it('works on face and combination categories alike', () => {
    const game = playAll(createGame(boca), [burn('F6'), burn('S')]);
    const state = getState(game);
    expect(state.sheet[0]?.F6).toBe(0);
    expect(state.sheet[1]?.S).toBe(0);
  });
});

describe('turns', () => {
  it('passes the turn to the next player in seating order', () => {
    let game = createGame(normal);
    expect(getState(game).currentPlayer).toBe(0);
    game = play(game, burn('F1'));
    expect(getState(game).currentPlayer).toBe(1);
    expect(getState(game).nextPlayer).toBe(2);
    game = play(game, burn('F1'));
    expect(getState(game).currentPlayer).toBe(2);
    expect(getState(game).nextPlayer).toBe(0);
  });

  it('lists only the current player\'s free categories by default', () => {
    const game = playAll(createGame(boca), [burn('F1'), burn('F2')]);
    expect(availableCategories(game)).toHaveLength(9);
    expect(availableCategories(game)).not.toContain('F1');
  });
});

describe('rounds', () => {
  it('closes a round only when every player has played', () => {
    let game = createGame(normal);
    game = playAll(game, [burn('F1'), burn('F1')]);
    expect(getState(game).round).toBe(1);
    expect(getState(game).playedInRound).toBe(2);
    game = play(game, burn('F1'));
    expect(getState(game).round).toBe(2);
    expect(getState(game).playedInRound).toBe(0);
    expect(getState(game).currentPlayer).toBe(0);
  });

  it('has nobody after the last turn of round 10', () => {
    const game = fullGame(boca);
    const almost = undo(game);
    expect(getState(almost).round).toBe(10);
    expect(getState(almost).currentPlayer).toBe(1);
    expect(getState(almost).nextPlayer).toBeNull();
  });
});

describe('end of game', () => {
  it('finishes after the tenth round, with every cell filled', () => {
    const state = getState(fullGame(normal));
    expect(state.status).toBe('finished');
    expect(state.round).toBe(10);
    expect(state.currentPlayer).toBeNull();
    for (const row of state.sheet) {
      expect(Object.values(row).every((cell) => cell !== null)).toBe(true);
    }
  });

  it('refuses moves after the end', () => {
    expect(() => play(fullGame(normal), burn('F1'))).toThrow(/terminou/);
    expect(availableCategories(fullGame(normal))).toEqual([]);
  });

  it('keeps playing after a Bozó de boca when the house rule is off', () => {
    const game = play(createGame(boca), { kind: 'combo', category: 'B', firstThrow: true });
    expect(getState(game).status).toBe('playing');
    expect(getState(game).instantWinner).toBeNull();
  });

  it('ends on the spot on a Bozó de boca when the house rule is on', () => {
    const config = { ...boca, bozoDeBocaWins: true };
    const game = playAll(createGame(config), [
      burn('F1'),
      { kind: 'combo', category: 'B', firstThrow: true },
    ]);
    const state = getState(game);
    expect(state.status).toBe('finished');
    expect(state.instantWinner).toBe(1);
    expect(() => play(game, burn('F2'))).toThrow(/terminou/);
  });

  it('does not end on a Bozó made after the first throw', () => {
    const game = play(createGame({ ...boca, bozoDeBocaWins: true }), {
      kind: 'combo',
      category: 'B',
      firstThrow: false,
    });
    expect(getState(game).status).toBe('playing');
  });
});

describe('undo', () => {
  it('reverts the points, frees the category and gives the turn back', () => {
    const before = play(createGame(normal), burn('F1'));
    const after = play(before, { kind: 'face', category: 'F5', dice: 4 });
    expect(getState(after).totals[1]).toBe(20);

    const undone = undo(after);
    const state = getState(undone);
    expect(state).toEqual(getState(before));
    expect(state.currentPlayer).toBe(1);
    expect(state.sheet[1]?.F5).toBeNull();
    expect(state.totals[1]).toBe(0);
  });

  it('goes back to the previous round when undoing its last move', () => {
    const game = playAll(createGame(boca), [burn('F1'), burn('F1')]);
    expect(getState(game).round).toBe(2);
    const state = getState(undo(game));
    expect(state.round).toBe(1);
    expect(state.currentPlayer).toBe(1);
  });

  it('reopens a finished game', () => {
    const state = getState(undo(fullGame(normal)));
    expect(state.status).toBe('playing');
    expect(state.round).toBe(10);
    expect(state.currentPlayer).toBe(2);
    expect(state.sheet[2]?.B).toBeNull();
  });

  it('reopens a game ended by a Bozó de boca', () => {
    const game = play(createGame({ ...boca, bozoDeBocaWins: true }), {
      kind: 'combo',
      category: 'B',
      firstThrow: true,
    });
    const state = getState(undo(game));
    expect(state.status).toBe('playing');
    expect(state.instantWinner).toBeNull();
  });

  it('can be repeated back to the start, and no further', () => {
    let game = playAll(createGame(normal), [burn('F1'), burn('F2')]);
    game = undo(undo(game));
    expect(canUndo(game)).toBe(false);
    expect(() => undo(game)).toThrow(GameError);
  });

  it('reports the last move for feedback', () => {
    const game = play(createGame(normal), { kind: 'face', category: 'F3', dice: 2 });
    expect(getState(game).lastMove).toEqual({
      player: 0,
      round: 1,
      move: { kind: 'face', category: 'F3', dice: 2 },
      points: 6,
    });
    expect(getState(undo(game)).lastMove).toBeNull();
  });
});

describe('rematch', () => {
  it('starts over with the same players, order and mode', () => {
    const game = rematch(fullGame({ ...boca, bozoDeBocaWins: true }));
    expect(game.moves).toEqual([]);
    expect(game.config).toEqual({ ...boca, bozoDeBocaWins: true });
  });
});
