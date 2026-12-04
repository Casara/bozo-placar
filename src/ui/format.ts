/** Wording shared by the screens. Points come from the domain, never computed here. */

import { CATEGORY_LABELS, faceValue, isFaceCategory, type Category, type Mode, type Move } from '../domain/index.ts';

export const MODE_LABELS: Readonly<Record<Mode, string>> = {
  normal: 'Normal',
  boca: 'De Boca',
};

export function pts(points: number): string {
  return points === 1 ? '1 pt' : `${points} pts`;
}

export function dice(count: number): string {
  return count === 1 ? '1 dado' : `${count} dados`;
}

export function categoryTitle(category: Category): string {
  const label = CATEGORY_LABELS[category];
  return isFaceCategory(category) ? `${label.short} · face ${faceValue(category)}` : `${label.short} · ${label.name}`;
}

/** "F4 · 3 dados", "Q · de boca", "B · queimada". */
export function describeMove(move: Move): string {
  const short = CATEGORY_LABELS[move.category].short;
  switch (move.kind) {
    case 'face':
      return `${short} · ${dice(move.dice)}`;
    case 'combo':
      return move.firstThrow
        ? `${short} · ${CATEGORY_LABELS[move.category].name} de boca`
        : `${short} · ${CATEGORY_LABELS[move.category].name}`;
    case 'burn':
      return `${short} · queimada`;
  }
}

const names = new Intl.ListFormat('pt-BR', { style: 'long', type: 'conjunction' });

/** "Ana", "Ana e Bia", "Ana, Bia e Caio". */
export function nameList(list: readonly string[]): string {
  return names.format(list);
}

export function ordinal(position: number): string {
  return `${position}º`;
}

export function formatDateTime(date: Date): string {
  if (Number.isNaN(date.getTime())) return 'data desconhecida';
  return date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}
