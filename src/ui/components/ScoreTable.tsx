import { CATEGORIES, CATEGORY_LABELS, isComboCategory, type Category, type GameState } from '../../domain/index.ts';
import { categoryTitle } from '../format.ts';

interface ScoreTableProps {
  players: readonly string[];
  state: GameState;
  /** Category picked in the move panel, highlighted in the current player's row. */
  selected?: Category | null;
  /** When given, the current player's empty cells can be tapped to pick them. */
  onSelect?: (category: Category) => void;
}

interface CellProps {
  value: number | null;
  category: Category;
  player: number;
  name: string;
  props: ScoreTableProps;
}

function Cell({ value, category, player, name, props }: CellProps) {
  const { state, selected, onSelect } = props;
  const isCurrent = state.currentPlayer === player;
  const isLast = state.lastMove?.player === player && state.lastMove.move.category === category;
  const classes = ['sheet__cell'];
  if (isComboCategory(category)) classes.push('sheet__cell--combo');
  if (value === 0) classes.push('sheet__cell--burned');
  if (isCurrent && selected === category) classes.push('sheet__cell--selected');
  if (isLast) classes.push('sheet__cell--flash');

  if (value === null && isCurrent && onSelect !== undefined) {
    return (
      <td className={[...classes, 'sheet__cell--open'].join(' ')}>
        <button
          type="button"
          className="sheet__pick"
          onClick={() => onSelect(category)}
          aria-label={`Marcar ${categoryTitle(category)} para ${name}`}
          aria-pressed={selected === category}
        />
      </td>
    );
  }

  const label = value === null ? 'vazia' : value === 0 ? '0, queimada' : String(value);
  return (
    <td className={classes.join(' ')} aria-label={`${CATEGORY_LABELS[category].name}: ${label}`}>
      {value ?? ''}
    </td>
  );
}

function headClass(category: Category): string {
  return isComboCategory(category) ? 'sheet__head sheet__head--combo' : 'sheet__head';
}

/**
 * The score sheet, in two layouts: players as rows (like the printed sheet)
 * on wide screens, and transposed (categories as rows, players as columns)
 * on narrow ones, where twelve columns would not fit. CSS shows one of them.
 */
export function ScoreTable(props: ScoreTableProps) {
  const { players, state } = props;
  const rowClass = (player: number) => (state.currentPlayer === player ? 'sheet__row--turn' : undefined);

  return (
    <div className="sheet">
      <div className="table-scroll sheet--wide">
        <table className="sheet__table">
          <caption className="visually-hidden">Tabela de pontuação</caption>
          <thead>
            <tr>
              <th scope="col" className="sheet__head sheet__head--name">
                Jogador
              </th>
              {CATEGORIES.map((category) => (
                <th key={category} scope="col" className={headClass(category)} title={categoryTitle(category)}>
                  {CATEGORY_LABELS[category].short}
                </th>
              ))}
              <th scope="col" className="sheet__head sheet__head--total">
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            {players.map((name, player) => (
              <tr key={player} className={rowClass(player)}>
                <th scope="row" className="sheet__name">
                  {name}
                  {state.currentPlayer === player && <span className="visually-hidden"> (vez)</span>}
                </th>
                {CATEGORIES.map((category) => (
                  <Cell
                    key={category}
                    value={state.sheet[player]?.[category] ?? null}
                    category={category}
                    player={player}
                    name={name}
                    props={props}
                  />
                ))}
                <td className="sheet__total">{state.totals[player]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="table-scroll sheet--tall">
        <table className="sheet__table">
          <caption className="visually-hidden">Tabela de pontuação</caption>
          <thead>
            <tr>
              <td className="sheet__corner" />
              {players.map((name, player) => (
                <th
                  key={player}
                  scope="col"
                  className={
                    state.currentPlayer === player ? 'sheet__player sheet__player--turn' : 'sheet__player'
                  }
                >
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CATEGORIES.map((category) => (
              <tr key={category}>
                <th scope="row" className={headClass(category)} title={categoryTitle(category)}>
                  {CATEGORY_LABELS[category].short}
                </th>
                {players.map((name, player) => (
                  <Cell
                    key={player}
                    value={state.sheet[player]?.[category] ?? null}
                    category={category}
                    player={player}
                    name={name}
                    props={props}
                  />
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="sheet__head sheet__head--total">
                Total
              </th>
              {players.map((_, player) => (
                <td key={player} className="sheet__total">
                  {state.totals[player]}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
