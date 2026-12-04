import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

import { MIN_PLAYERS } from '../../domain/index.ts';
import { DownIcon, GripIcon, PlusIcon, TrashIcon, UpIcon } from './Icons.tsx';

export interface PlayerEntry {
  /** Stable React key: names can be empty or repeated while typing. */
  readonly id: number;
  readonly name: string;
}

export const MAX_PLAYERS = 12;

interface PlayerListProps {
  players: readonly PlayerEntry[];
  onChange: (players: PlayerEntry[]) => void;
  onAdd: () => void;
  /** Name shown as placeholder and used when the field is left blank. */
  defaultName: (index: number) => string;
}

function move<T>(list: readonly T[], from: number, to: number): T[] {
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  if (item !== undefined) copy.splice(to, 0, item);
  return copy;
}

/**
 * Players in turn order. Reordering works three ways: dragging the handle
 * (pointer events, so it also works with touch, unlike HTML5 drag and
 * drop), the up/down buttons, and the arrow keys on the focused handle.
 */
export function PlayerList({ players, onChange, onAdd, defaultName }: PlayerListProps) {
  const listRef = useRef<HTMLOListElement>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState('');

  const label = (index: number) => players[index]?.name.trim() || defaultName(index);

  const reorder = (from: number, to: number, announce: boolean) => {
    if (to < 0 || to >= players.length || from === to) return;
    onChange(move(players, from, to));
    if (announce) setAnnouncement(`${label(from)} agora é o ${to + 1}º a jogar.`);
  };

  const onPointerDown = (index: number) => (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(index);
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (dragging === null || listRef.current === null) return;
    const items = Array.from(listRef.current.children) as HTMLElement[];
    const target = items.findIndex((item) => {
      const rect = item.getBoundingClientRect();
      return event.clientY >= rect.top && event.clientY <= rect.bottom;
    });
    if (target !== -1 && target !== dragging) {
      reorder(dragging, target, false);
      setDragging(target);
    }
  };

  const onPointerUp = () => {
    if (dragging !== null) setAnnouncement(`${label(dragging)} agora é o ${dragging + 1}º a jogar.`);
    setDragging(null);
  };

  const onHandleKey = (index: number) => (event: KeyboardEvent<HTMLButtonElement>) => {
    const delta = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
    if (delta === 0) return;
    event.preventDefault();
    reorder(index, index + delta, true);
    // Keep focus on the handle of the player that moved.
    requestAnimationFrame(() => {
      const handles = listRef.current?.querySelectorAll<HTMLButtonElement>('.player-row__handle');
      handles?.[index + delta]?.focus();
    });
  };

  const rename = (index: number, name: string) => { onChange(players.map((player, i) => (i === index ? { ...player, name } : player))); };

  const remove = (index: number) => {
    setAnnouncement(`${label(index)} removido.`);
    onChange(players.filter((_, i) => i !== index));
  };

  return (
    <div className="players">
      <ol className="players__list" ref={listRef}>
        {players.map((player, index) => (
          <li key={player.id} className={dragging === index ? 'player-row is-dragging' : 'player-row'}>
            <button
              type="button"
              className="player-row__handle"
              aria-label={`Reordenar ${label(index)}, ${index + 1}º a jogar. Use as setas para mover.`}
              onPointerDown={onPointerDown(index)}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onKeyDown={onHandleKey(index)}
            >
              <GripIcon />
            </button>
            <span className="player-row__order" aria-hidden="true">
              {index + 1}
            </span>
            <input
              className="player-row__name"
              type="text"
              value={player.name}
              placeholder={defaultName(index)}
              aria-label={`Nome do ${index + 1}º jogador`}
              maxLength={24}
              autoComplete="off"
              enterKeyHint="next"
              onChange={(event) => rename(index, event.target.value)}
            />
            <button
              type="button"
              className="icon-button"
              aria-label={`Subir ${label(index)}`}
              disabled={index === 0}
              onClick={() => reorder(index, index - 1, true)}
            >
              <UpIcon />
            </button>
            <button
              type="button"
              className="icon-button"
              aria-label={`Descer ${label(index)}`}
              disabled={index === players.length - 1}
              onClick={() => reorder(index, index + 1, true)}
            >
              <DownIcon />
            </button>
            <button
              type="button"
              className="icon-button icon-button--danger"
              aria-label={`Remover ${label(index)}`}
              disabled={players.length <= MIN_PLAYERS}
              onClick={() => remove(index)}
            >
              <TrashIcon />
            </button>
          </li>
        ))}
      </ol>
      <button type="button" className="button button--ghost" onClick={onAdd} disabled={players.length >= MAX_PLAYERS}>
        <PlusIcon /> Adicionar jogador
      </button>
      <p className="visually-hidden" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
