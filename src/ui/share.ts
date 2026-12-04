/** Sharing the app or a result: the system share sheet, or the clipboard. */

import { getState, ranking, type Game } from '../domain/index.ts';
import { MODE_LABELS, nameList, ordinal, pts } from './format.ts';

export interface ShareContent {
  title: string;
  text: string;
  url: string;
}

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';

export const APP_SHARE_TEXT = 'Placar de General Bozó para jogar com dados de verdade.';

/** The app's published address, from wherever it is running. */
export function appUrl(): string {
  return new URL(import.meta.env.BASE_URL, window.location.origin).href;
}

/**
 * The final ranking as plain text, for a chat:
 *
 *   Bozó Placar · De Boca · 10 rodadas
 *   Ana venceu!
 *   1º Ana: 218 pts
 *   2º Rodrigo: 156 pts
 */
export function resultShareText(game: Game): string {
  const state = getState(game);
  const entries = ranking(game);
  const instant = entries.find((entry) => entry.instantWin);
  const winners = entries.filter((entry) => entry.position === 1);
  const tied = (position: number) => entries.filter((entry) => entry.position === position).length > 1;

  const headline =
    instant !== undefined
      ? `${instant.name} venceu com Bozó de boca!`
      : winners.length > 1
        ? `Empate: ${nameList(winners.map((winner) => winner.name))}`
        : `${winners[0]?.name ?? ''} venceu!`;
  const rounds = state.instantWinner === null ? `${state.round} rodadas` : `rodada ${state.round}`;

  return [
    `Bozó Placar · ${MODE_LABELS[game.config.mode]} · ${rounds}`,
    headline,
    ...entries.map((entry) => {
      const note = entry.instantWin ? ' (Bozó de boca)' : tied(entry.position) ? ' (empate)' : '';
      return `${ordinal(entry.position)} ${entry.name}: ${pts(entry.total)}${note}`;
    }),
  ].join('\n');
}

/**
 * Opens the system share sheet where there is one (phones, some desktop
 * browsers), otherwise copies the text and the link to the clipboard.
 */
export async function shareOrCopy(content: ShareContent): Promise<ShareOutcome> {
  if (typeof navigator.share === 'function' && (navigator.canShare?.(content) ?? true)) {
    try {
      await navigator.share(content);
      return 'shared';
    } catch (error) {
      // Closing the sheet is a choice, not a failure.
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    }
  }
  try {
    await navigator.clipboard.writeText(`${content.text}\n${content.url}`);
    return 'copied';
  } catch {
    return 'failed';
  }
}
