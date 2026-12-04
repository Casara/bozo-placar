import { useEffect, useState } from 'react';

import { ROUNDS, getState, play, type Category, type Game, type Move } from '../../domain/index.ts';
import { MovePanel } from '../components/MovePanel.tsx';
import { ScoreTable } from '../components/ScoreTable.tsx';
import { describeMove, MODE_LABELS, pts } from '../format.ts';
import { useWakeLock } from '../hooks/useWakeLock.ts';

interface GameScreenProps {
  game: Game;
  onPlay: (move: Move) => void;
  onUndo: () => void;
}

interface Toast {
  id: number;
  text: string;
}

export function GameScreen({ game, onPlay, onUndo }: GameScreenProps) {
  const state = getState(game);
  const [selected, setSelected] = useState<Category | null>(null);
  const [pending, setPending] = useState<Move | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  useWakeLock(true);

  useEffect(() => {
    if (toast === null) return;
    const timer = setTimeout(() => { setToast(null); }, 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const select = (category: Category | null) => {
    setSelected(category);
    setPending(null);
  };

  const confirm = (move: Move) => {
    const player = state.currentPlayer;
    onPlay(move);
    select(null);
    if (player === null) return;
    const after = getState(play(game, move));
    const roundClosed = after.status === 'playing' && after.round > state.round;
    const points = after.lastMove?.points ?? 0;
    setToast({
      id: Date.now(),
      text: `${game.config.players[player]}: ${describeMove(move)} = ${pts(points)}${
        roundClosed ? ` · Rodada ${state.round} concluída` : ''
      }`,
    });
  };

  const undo = () => {
    select(null);
    setToast(state.lastMove === null ? null : { id: Date.now(), text: `Desfeito: ${describeMove(state.lastMove.move)}` });
    onUndo();
  };

  const playersCount = game.config.players.length;
  const progress = game.moves.length / (ROUNDS * playersCount);

  return (
    <main className="screen screen--game">
      <div className="status" role="status">
        <div className="status__round">
          <span className="status__label">Rodada</span>
          <span className="status__value">
            {state.round}
            <small>/{ROUNDS}</small>
          </span>
        </div>
        <div className="status__progress">
          <div
            className="progress"
            role="progressbar"
            aria-label="Progresso da partida"
            aria-valuemin={0}
            aria-valuemax={ROUNDS * playersCount}
            aria-valuenow={game.moves.length}
          >
            <div className="progress__bar" style={{ width: `${progress * 100}%` }} />
          </div>
          <span className="status__detail">
            {state.playedInRound} de {playersCount} jogaram nesta rodada · {MODE_LABELS[game.config.mode]}
            {game.config.bozoDeBocaWins && ' · Bozó de boca vence'}
          </span>
        </div>
      </div>

      <div className="game-layout">
        <MovePanel
          game={game}
          state={state}
          selected={selected}
          pending={pending}
          onSelect={select}
          onPending={setPending}
          onConfirm={confirm}
          onUndo={undo}
        />
        <section className="card game-layout__sheet" aria-label="Placar">
          <ScoreTable players={game.config.players} state={state} selected={selected} onSelect={select} />
        </section>
      </div>

      <div className="toast-region" aria-live="polite">
        {toast !== null && (
          <div key={toast.id} className="toast">
            {toast.text}
          </div>
        )}
      </div>
    </main>
  );
}
