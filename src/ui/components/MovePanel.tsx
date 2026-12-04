import {
  CATEGORIES,
  CATEGORY_LABELS,
  DICE_COUNT,
  faceValue,
  isFaceCategory,
  movePoints,
  type Category,
  type Game,
  type GameState,
  type Move,
} from '../../domain/index.ts';
import { describeMove, dice, pts } from '../format.ts';
import { CheckIcon, FlameIcon, UndoIcon } from './Icons.tsx';

interface MovePanelProps {
  game: Game;
  state: GameState;
  selected: Category | null;
  pending: Move | null;
  onSelect: (category: Category | null) => void;
  onPending: (move: Move | null) => void;
  onConfirm: (move: Move) => void;
  onUndo: () => void;
}

function sameMove(a: Move | null, b: Move): boolean {
  return a !== null && JSON.stringify(a) === JSON.stringify(b);
}

/** The ways to fill `category`, each with its points already worked out. */
function optionsFor(category: Category, game: Game): { move: Move; points: number; hint: string }[] {
  const mode = game.config.mode;
  const options: { move: Move; points: number; hint: string }[] = [];
  if (isFaceCategory(category)) {
    for (let count = 1; count <= DICE_COUNT; count++) {
      const move: Move = { kind: 'face', category, dice: count };
      options.push({ move, points: movePoints(move, mode), hint: dice(count) });
    }
  } else {
    const plain: Move = { kind: 'combo', category, firstThrow: false };
    options.push({
      move: plain,
      points: movePoints(plain, mode),
      hint: mode === 'boca' ? 'Fora de boca' : CATEGORY_LABELS[category].name,
    });
    if (mode === 'boca') {
      const boca: Move = { kind: 'combo', category, firstThrow: true };
      options.push({ move: boca, points: movePoints(boca, mode), hint: 'De boca (1º arremesso)' });
    }
  }
  return options;
}

export function MovePanel(props: MovePanelProps) {
  const { game, state, selected, pending, onSelect, onPending, onConfirm, onUndo } = props;
  const player = state.currentPlayer;
  if (player === null) return null;
  const row = state.sheet[player];
  const name = game.config.players[player] ?? '';
  const nextName = state.nextPlayer === null ? null : game.config.players[state.nextPlayer];
  const lastMove = state.lastMove;

  return (
    <section className="panel" aria-labelledby="panel-title">
      <div className="panel__turn">
        <p className="panel__eyebrow">Vez de</p>
        <h2 id="panel-title" className="panel__player">
          {name}
        </h2>
        <p className="panel__next">{nextName === null ? 'Última jogada da partida' : `Depois: ${nextName}`}</p>
      </div>

      <fieldset className="panel__step">
        <legend className="panel__legend">1. Casa</legend>
        <div className="category-grid">
          {CATEGORIES.map((category) => {
            const value = row?.[category] ?? null;
            const filled = value !== null;
            const classes = ['category-button'];
            if (!isFaceCategory(category)) classes.push('category-button--combo');
            if (selected === category) classes.push('is-selected');
            return (
              <button
                key={category}
                type="button"
                className={classes.join(' ')}
                disabled={filled}
                aria-pressed={selected === category}
                onClick={() => onSelect(selected === category ? null : category)}
              >
                <span className="category-button__short">{CATEGORY_LABELS[category].short}</span>
                <span className="category-button__sub">
                  {filled ? (value === 0 ? 'queimada' : pts(value)) : isFaceCategory(category) ? `face ${faceValue(category)}` : CATEGORY_LABELS[category].name}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {selected !== null && (
        <fieldset className="panel__step">
          <legend className="panel__legend">
            2. {isFaceCategory(selected) ? `Quantos dados com face ${faceValue(selected)}?` : 'Pontuação'}
          </legend>
          <div className={isFaceCategory(selected) ? 'option-grid option-grid--dice' : 'option-grid'}>
            {optionsFor(selected, game).map(({ move, points, hint }) => (
              <button
                key={JSON.stringify(move)}
                type="button"
                className={sameMove(pending, move) ? 'option-button is-selected' : 'option-button'}
                aria-pressed={sameMove(pending, move)}
                onClick={() => onPending(move)}
              >
                <span className="option-button__hint">{hint}</span>
                <span className="option-button__points">
                  {points}
                  <small> pts</small>
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className={
              sameMove(pending, { kind: 'burn', category: selected })
                ? 'option-button option-button--burn is-selected'
                : 'option-button option-button--burn'
            }
            aria-pressed={sameMove(pending, { kind: 'burn', category: selected })}
            onClick={() => onPending({ kind: 'burn', category: selected })}
          >
            <FlameIcon /> Queimar jogada <span className="option-button__points">0</span>
          </button>
        </fieldset>
      )}

      {pending !== null && (
        <div className="panel__confirm">
          <button type="button" className="button button--primary button--big" onClick={() => onConfirm(pending)}>
            <CheckIcon />
            <span>
              Confirmar {describeMove(pending)} = <strong>{pts(movePoints(pending, game.config.mode))}</strong>
            </span>
          </button>
        </div>
      )}

      <div className="panel__footer">
        <button type="button" className="button button--ghost" onClick={onUndo} disabled={lastMove === null}>
          <UndoIcon />
          {lastMove === null
            ? 'Desfazer'
            : `Desfazer ${game.config.players[lastMove.player] ?? ''}: ${describeMove(lastMove.move)}`}
        </button>
      </div>
    </section>
  );
}
