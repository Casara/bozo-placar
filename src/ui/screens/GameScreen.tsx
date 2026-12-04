import { useState } from 'react';

import { ROUNDS, getState, play, type Category, type Game, type Move } from '../../domain/index.ts';
import { MovePanel } from '../components/MovePanel.tsx';
import { ScoreTable } from '../components/ScoreTable.tsx';
import { ToastRegion } from '../components/ToastRegion.tsx';
import { describeMove, MODE_LABELS, pts } from '../format.ts';
import { useToast } from '../hooks/useToast.ts';
import { useWakeLock } from '../hooks/useWakeLock.ts';

interface GameScreenProps {
  game: Game;
  onPlay: (move: Move) => void;
  onUndo: () => void;
}

export function GameScreen({ game, onPlay, onUndo }: GameScreenProps) {
  const state = getState(game);
  const [selected, setSelected] = useState<Category | null>(null);
  const [pending, setPending] = useState<Move | null>(null);
  const [toast, showToast] = useToast();
  useWakeLock(true);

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
    showToast(
      `${game.config.players[player]}: ${describeMove(move)} = ${pts(points)}${
        roundClosed ? ` · Rodada ${state.round} concluída` : ''
      }`,
    );
  };

  const undo = () => {
    select(null);
    showToast(state.lastMove === null ? null : `Desfeito: ${describeMove(state.lastMove.move)}`);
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

      <ToastRegion toast={toast} />
    </main>
  );
}
