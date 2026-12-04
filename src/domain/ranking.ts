import { getState, type Game } from './game.ts';
import { DEFAULT_RULES, type Rules } from './rules.ts';

export interface RankingEntry {
  readonly player: number;
  readonly name: string;
  readonly total: number;
  /** 1-based; tied players share a position and the next one is skipped (1, 1, 3). */
  readonly position: number;
  /** Won on the spot with a Bozó de boca (house rule). */
  readonly instantWin: boolean;
}

/**
 * Players by total, highest first. Ties share a position ("standard
 * competition ranking") and are listed in turn order: the rules define no
 * tie-breaker, so none is made up here.
 *
 * When the game ended on a Bozó de boca, its player is first regardless of
 * points and everyone else is ranked from second place on.
 */
export function ranking(game: Game, rules: Rules = DEFAULT_RULES): RankingEntry[] {
  const state = getState(game, rules);
  const winner = state.instantWinner;
  const entries = game.config.players.map((name, player) => ({
    player,
    name,
    total: state.totals[player] ?? 0,
  }));

  const others = entries
    .filter((entry) => entry.player !== winner)
    .sort((a, b) => b.total - a.total || a.player - b.player);

  const offset = winner === null ? 0 : 1;
  const ranked: RankingEntry[] = [];
  others.forEach((entry, index) => {
    const previous = ranked[ranked.length - 1];
    const position =
      previous !== undefined && previous.total === entry.total && index > 0
        ? previous.position
        : index + 1 + offset;
    ranked.push({ ...entry, position, instantWin: false });
  });

  if (winner === null) return ranked;
  const champion = entries[winner];
  if (champion === undefined) return ranked;
  return [{ ...champion, position: 1, instantWin: true }, ...ranked];
}
