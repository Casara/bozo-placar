import { useEffect } from 'react';

import { getState, ranking, type Game } from '../../domain/index.ts';
import { ScoreTable } from '../components/ScoreTable.tsx';
import { TrophyIcon, UndoIcon } from '../components/Icons.tsx';
import { describeMove, MODE_LABELS, nameList, ordinal, pts } from '../format.ts';

interface ResultScreenProps {
  game: Game;
  onRematch: () => void;
  onNewSetup: () => void;
  onUndo: () => void;
}

export function ResultScreen({ game, onRematch, onNewSetup, onUndo }: ResultScreenProps) {
  const state = getState(game);
  // The last move was made at the bottom of the sheet: start from the podium.
  // Braces matter: an effect may only return a cleanup function, and recent
  // browsers make scrollTo return a Promise.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);
  const entries = ranking(game);
  const winners = entries.filter((entry) => entry.position === 1);
  const instant = entries.find((entry) => entry.instantWin);
  const tiedAt = (position: number) => entries.filter((entry) => entry.position === position).length > 1;

  const headline =
    instant !== undefined
      ? `${instant.name} venceu com Bozó de boca!`
      : winners.length > 1
        ? `Empate: ${nameList(winners.map((w) => w.name))}`
        : `${winners[0]?.name ?? ''} venceu!`;

  return (
    <main className="screen">
      <section className="card result" aria-labelledby="result-title">
        <p className="result__eyebrow">
          Fim de jogo · {MODE_LABELS[game.config.mode]}
          {state.instantWinner === null ? ` · ${state.round} rodadas` : ` · rodada ${state.round}`}
        </p>
        <h1 id="result-title" className="result__title">
          <TrophyIcon /> {headline}
        </h1>

        <ol className="ranking">
          {entries.map((entry) => (
            <li key={entry.player} className={entry.position === 1 ? 'ranking__row is-winner' : 'ranking__row'}>
              <span className="ranking__position">{ordinal(entry.position)}</span>
              <span className="ranking__name">
                {entry.name}
                {entry.instantWin && <span className="badge">Bozó de boca</span>}
                {tiedAt(entry.position) && <span className="badge badge--muted">empate</span>}
              </span>
              <span className="ranking__total">{pts(entry.total)}</span>
            </li>
          ))}
        </ol>

        <div className="result__actions">
          <button type="button" className="button button--primary button--big" onClick={onRematch}>
            Revanche (mesmos jogadores)
          </button>
          <button type="button" className="button button--ghost" onClick={onNewSetup}>
            Nova configuração
          </button>
        </div>
      </section>

      <section className="card" aria-label="Tabela completa">
        <ScoreTable players={game.config.players} state={state} />
        {state.lastMove !== null && (
          <div className="result__undo">
            <button type="button" className="button button--ghost" onClick={onUndo}>
              <UndoIcon /> Anotou errado? Desfazer {game.config.players[state.lastMove.player]}:{' '}
              {describeMove(state.lastMove.move)}
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
