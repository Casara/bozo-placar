import { describe, expect, it } from 'vitest';

import {
  CATEGORIES,
  DEFAULT_RULES,
  ROUNDS,
  comboPoints,
  faceValue,
  facePoints,
  isComboCategory,
  isFaceCategory,
} from './rules.ts';

describe('categories', () => {
  it('has ten categories, one per round', () => {
    expect(CATEGORIES).toEqual(['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F', 'S', 'Q', 'B']);
    expect(ROUNDS).toBe(10);
  });

  it('tells face categories from combinations', () => {
    expect(CATEGORIES.filter(isFaceCategory)).toEqual(['F1', 'F2', 'F3', 'F4', 'F5', 'F6']);
    expect(CATEGORIES.filter(isComboCategory)).toEqual(['F', 'S', 'Q', 'B']);
  });
});

describe('face points', () => {
  it('maps each face category to its face value', () => {
    expect(['F1', 'F2', 'F3', 'F4', 'F5', 'F6'].map((c) => faceValue(c as 'F1'))).toEqual([
      1, 2, 3, 4, 5, 6,
    ]);
  });

  it('multiplies the number of dice by the face: three 4s in F4 = 12', () => {
    expect(facePoints('F4', 3)).toBe(12);
    expect(facePoints('F1', 1)).toBe(1);
    expect(facePoints('F6', 5)).toBe(30);
  });
});

describe('combination points', () => {
  it('scores F, S, Q and B as 20, 30, 40 and 50 in Normal mode', () => {
    expect(comboPoints('F', 'normal', false)).toBe(20);
    expect(comboPoints('S', 'normal', false)).toBe(30);
    expect(comboPoints('Q', 'normal', false)).toBe(40);
    expect(comboPoints('B', 'normal', false)).toBe(50);
  });

  it('never adds the De Boca bonus in Normal mode', () => {
    expect(comboPoints('Q', 'normal', true)).toBe(40);
  });

  it('adds 5 points in De Boca mode on the first throw: Quadra de boca = 45', () => {
    expect(comboPoints('F', 'boca', true)).toBe(25);
    expect(comboPoints('S', 'boca', true)).toBe(35);
    expect(comboPoints('Q', 'boca', true)).toBe(45);
    expect(comboPoints('B', 'boca', true)).toBe(55);
  });

  it('adds nothing in De Boca mode when not on the first throw', () => {
    expect(comboPoints('Q', 'boca', false)).toBe(40);
  });

  it('reads the values from the rules configuration', () => {
    const houseRules = { ...DEFAULT_RULES, comboPoints: { F: 25, S: 30, Q: 40, B: 100 }, bocaBonus: 10 };
    expect(comboPoints('F', 'normal', false, houseRules)).toBe(25);
    expect(comboPoints('B', 'boca', true, houseRules)).toBe(110);
  });
});
