/**
 * Scoring rules of General Bozó, in one place. Everything that computes
 * points (and the in-app rules screen) reads from here, so a house rule
 * change is a change to this file only.
 */

export const FACE_CATEGORIES = ['F1', 'F2', 'F3', 'F4', 'F5', 'F6'] as const;
export const COMBO_CATEGORIES = ['F', 'S', 'Q', 'B'] as const;
export const CATEGORIES = [...FACE_CATEGORIES, ...COMBO_CATEGORIES] as const;

export type FaceCategory = (typeof FACE_CATEGORIES)[number];
export type ComboCategory = (typeof COMBO_CATEGORIES)[number];
export type Category = (typeof CATEGORIES)[number];

export type Mode = 'normal' | 'boca';

/** Number of dice in the cup: also the most dice a face category can count. */
export const DICE_COUNT = 5;

/** One round per category: every player fills exactly one cell per round. */
export const ROUNDS = CATEGORIES.length;

export interface Rules {
  /** Points of each combination in Normal mode. */
  readonly comboPoints: Readonly<Record<ComboCategory, number>>;
  /** Extra points for a combination made on the first throw, in De Boca mode. */
  readonly bocaBonus: number;
}

export const DEFAULT_RULES: Rules = {
  comboPoints: { F: 20, S: 30, Q: 40, B: 50 },
  bocaBonus: 5,
};

export const CATEGORY_LABELS: Readonly<Record<Category, { short: string; name: string }>> = {
  F1: { short: 'F1', name: 'Face 1' },
  F2: { short: 'F2', name: 'Face 2' },
  F3: { short: 'F3', name: 'Face 3' },
  F4: { short: 'F4', name: 'Face 4' },
  F5: { short: 'F5', name: 'Face 5' },
  F6: { short: 'F6', name: 'Face 6' },
  F: { short: 'F', name: 'Full' },
  S: { short: 'S', name: 'Seguida' },
  Q: { short: 'Q', name: 'Quadra' },
  B: { short: 'B', name: 'Bozó' },
};

export function isFaceCategory(category: Category): category is FaceCategory {
  return (FACE_CATEGORIES as readonly Category[]).includes(category);
}

export function isComboCategory(category: Category): category is ComboCategory {
  return (COMBO_CATEGORIES as readonly Category[]).includes(category);
}

export function isCategory(value: unknown): value is Category {
  return typeof value === 'string' && (CATEGORIES as readonly string[]).includes(value);
}

/** The face value a face category counts: F4 → 4. */
export function faceValue(category: FaceCategory): number {
  return FACE_CATEGORIES.indexOf(category) + 1;
}

/** Points for `dice` dice showing the face of `category`: three 4s in F4 → 12. */
export function facePoints(category: FaceCategory, dice: number): number {
  return dice * faceValue(category);
}

/**
 * Points for a combination. The De Boca bonus applies only in De Boca mode
 * and only when the combination came out on the first throw.
 */
export function comboPoints(
  category: ComboCategory,
  mode: Mode,
  firstThrow: boolean,
  rules: Rules = DEFAULT_RULES,
): number {
  const bonus = mode === 'boca' && firstThrow ? rules.bocaBonus : 0;
  return rules.comboPoints[category] + bonus;
}
