import { useEffect } from 'react';

import { getState, ranking, type Game } from '../../domain/index.ts';
import { ScoreTable } from '../components/ScoreTable.tsx';
import { ShareIcon, UndoIcon } from '../components/Icons.tsx';
import { describeMove, MODE_LABELS, nameList, ordinal } from '../format.ts';

interface ResultScreenProps {
  game: Game;
  onRematch: () => void;
  onNewSetup: () => void;
  onUndo: () => void;
  onShare: () => void;
}

export function ResultScreen({ game, onRematch, onNewSetup, onUndo, onShare }: ResultScreenProps) {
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
  // Bars are relative to the highest total, which is not the winner's when a
  // Bozó de boca ended the game.
  const highest = Math.max(1, ...entries.map((entry) => entry.total));
  const share = (points: number) => `${(100 * points) / highest}%`;

  const headline =
    instant !== undefined
      ? `${instant.name} venceu com Bozó de boca!`
      : winners.length > 1
        ? `Empate: ${nameList(winners.map((w) => w.name))}`
        : `${winners[0]?.name ?? ''} venceu!`;

  return (
    <main className="screen">
      <section className="result" aria-labelledby="result-title">
        <header>
          <p className="result__eyebrow">
            Fim de jogo · {MODE_LABELS[game.config.mode]}
            {state.instantWinner === null ? ` · ${state.round} rodadas` : ` · rodada ${state.round}`}
          </p>
          <h1 id="result-title" className="result__title">
            {headline}
          </h1>
        </header>

        <ol className="ranking">
          {entries.map((entry) => (
            <li key={entry.player} className={entry.position === 1 ? 'ranking__card is-winner' : 'ranking__card'}>
              <div className="ranking__line">
                <span className="ranking__position">{ordinal(entry.position)}</span>
                <span className="ranking__name">
                  {entry.name}
                  {entry.instantWin && <span className="badge">Bozó de boca</span>}
                  {tiedAt(entry.position) && <span className="badge badge--muted">empate</span>}
                </span>
                <span className="ranking__total">
                  {entry.total} <small>{entry.total === 1 ? 'pt' : 'pts'}</small>
                </span>
              </div>
              <div className="ranking__bar" aria-hidden="true">
                <span className="ranking__bar-faces" style={{ width: share(entry.faces) }} />
                <span className="ranking__bar-combos" style={{ width: share(entry.combinations) }} />
              </div>
              <p className="ranking__detail">
                Faces {entry.faces} · Combinações {entry.combinations}
                {entry.burned > 0 && ` · ${entry.burned === 1 ? '1 queimada' : `${entry.burned} queimadas`}`}
              </p>
            </li>
          ))}
        </ol>

        <p className="ranking__legend" aria-hidden="true">
          <span className="ranking__key ranking__key--faces" /> Faces (F1–F6)
          <span className="ranking__key ranking__key--combos" /> Combinações (F, S, Q, B)
        </p>

        <div className="result__actions">
          <button type="button" className="button button--primary button--big" onClick={onRematch}>
            Revanche (mesmos jogadores)
          </button>
          <button type="button" className="button button--ghost" onClick={onShare}>
            <ShareIcon /> Compartilhar resultado
          </button>
          <button type="button" className="button button--ghost" onClick={onNewSetup}>
            Nova configuração
          </button>
          <a className="result__table-link" href="#tabela">
            Ver a tabela completa
          </a>
        </div>
      </section>

      <section id="tabela" className="card" aria-label="Tabela completa">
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
