// Prints a FigCraft script (JSON) that draws every screen of the app into
// design/bozo-placar.figcraft and exports the link-preview image to
// public/og.png (make design does it all).
//
// The file is a design reference, rebuilt from the code, so it never drifts
// from it:
// - colors are FigCraft variables made from src/styles/theme.css, one mode
//   per theme (Claro, Escuro), and every layer is bound to them;
// - icons are the paths of src/ui/components/Icons.tsx;
// - score sheets, totals and rankings come from the real domain.
// Edits made in FigCraft are lost on the next run: bring a design decision
// back into theme.css and the components, then rebuild the file.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  CATEGORIES,
  CATEGORY_LABELS,
  COMBO_CATEGORIES,
  DEFAULT_RULES,
  FACE_CATEGORIES,
  ROUNDS,
  availableCategories,
  createGame,
  getState,
  isComboCategory,
  movePoints,
  play,
  ranking,
} from '../src/domain/index.ts';

const root = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const FONT = 'Inter';

// ---------- Tokens: theme.css → variables with a Claro and an Escuro mode ----------

const css = readFileSync(root('src/styles/theme.css'), 'utf8');
const darkStart = css.indexOf("[data-theme='dark']");
const colorsOf = (block) =>
  Object.fromEntries([...block.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map((m) => [m[1], m[2]]));
const light = colorsOf(css.slice(0, darkStart));
const dark = colorsOf(css.slice(darkStart));
const TOKENS = Object.keys(light).filter((name) => name in dark);

// ---------- Icons: the 24×24 stroked paths of Icons.tsx ----------

const iconSource = readFileSync(root('src/ui/components/Icons.tsx'), 'utf8');
const ICONS = Object.fromEntries(
  [...iconSource.matchAll(/export const (\w+)Icon = \(\) => \(([\s\S]*?)\n\);/g)].map(([, name, body]) => {
    const strokes = [...body.matchAll(/<path d="([^"]+)"(?! fill)/g)].map((m) => m[1]);
    const dots = [...body.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"( fill)?/g)].map(
      ([, cx, cy, r, filled]) => ({ cx: +cx, cy: +cy, r: +r, filled: filled !== undefined }),
    );
    return [name, { strokes, dots }];
  }),
);

// ---------- Script and layer helpers ----------

const script = [];
const cmd = (command, params) => script.push({ command, params });
const v = (token) => {
  if (!TOKENS.includes(token)) throw new Error(`unknown token ${token}`);
  return { $var: token };
};

const text = (characters, size, weight = 400, color = 'text', props = {}) => ({
  type: 'text',
  characters,
  props: { fontFamily: FONT, fontSize: size, fontWeight: weight, fill: v(color), ...props },
});

const frame = (name, children = [], props = {}) => ({
  type: 'frame',
  name,
  props: { fill: null, ...props },
  children,
});

const row = (name, children, props = {}) =>
  frame(name, children, { layout: 'horizontal', crossAlign: 'center', sizingH: 'fill', sizingV: 'hug', ...props });
const column = (name, children, props = {}) =>
  frame(name, children, { layout: 'vertical', sizingH: 'fill', sizingV: 'hug', ...props });

/**
 * The top-left corner of an SVG path's box. FigCraft puts a new vector's
 * box at the given x/y, so each path needs its own offset inside the icon.
 * Handles the commands Icons.tsx uses (M L H V C A Z, absolute or relative);
 * curves and arcs are sampled, which is exact enough at this size.
 */
function pathOrigin(d) {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)/g);
  const points = [];
  let i = 0;
  let command = '';
  let [x, y] = [0, 0];
  let start = [0, 0];
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) command = tokens[i++];
    const rel = command === command.toLowerCase();
    const [ox, oy] = rel ? [x, y] : [0, 0];
    switch (command.toUpperCase()) {
      case 'M':
        [x, y] = [ox + num(), oy + num()];
        start = [x, y];
        command = rel ? 'l' : 'L'; // further pairs are line-tos
        break;
      case 'L':
        [x, y] = [ox + num(), oy + num()];
        break;
      case 'H':
        x = (rel ? x : 0) + num();
        break;
      case 'V':
        y = (rel ? y : 0) + num();
        break;
      case 'C': {
        const p = [[x, y], [ox + num(), oy + num()], [ox + num(), oy + num()], [ox + num(), oy + num()]];
        for (let t = 0; t <= 1; t += 0.05) {
          const u = 1 - t;
          const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
          points.push([w.reduce((a, k, j) => a + k * p[j][0], 0), w.reduce((a, k, j) => a + k * p[j][1], 0)]);
        }
        [x, y] = p[3];
        break;
      }
      case 'A': {
        let [rx, ry] = [Math.abs(num()), Math.abs(num())];
        num(); // x-axis rotation: always 0 in Icons.tsx
        const large = num();
        const sweep = num();
        const [x2, y2] = [ox + num(), oy + num()];
        // Endpoint to center parameterization (SVG spec, F.6.5), no rotation.
        const [dx, dy] = [(x - x2) / 2, (y - y2) / 2];
        const scale = Math.sqrt(Math.max(1, (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry)));
        rx *= scale;
        ry *= scale;
        const sign = large === sweep ? -1 : 1;
        const num2 = rx * rx * ry * ry - rx * rx * dy * dy - ry * ry * dx * dx;
        const coef = sign * Math.sqrt(Math.max(0, num2 / (rx * rx * dy * dy + ry * ry * dx * dx)));
        const [cx, cy] = [coef * ((rx * dy) / ry) + (x + x2) / 2, coef * (-(ry * dx) / rx) + (y + y2) / 2];
        const angle = (ux, uy) => Math.atan2(uy, ux);
        const a1 = angle((x - cx) / rx, (y - cy) / ry);
        let delta = angle((x2 - cx) / rx, (y2 - cy) / ry) - a1;
        if (sweep && delta < 0) delta += 2 * Math.PI;
        if (!sweep && delta > 0) delta -= 2 * Math.PI;
        for (let k = 0; k <= 32; k++) {
          const a = a1 + (delta * k) / 32;
          points.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
        }
        [x, y] = [x2, y2];
        break;
      }
      case 'Z':
        [x, y] = start;
        break;
      default:
        throw new Error(`path command ${command} not handled in ${d}`);
    }
    points.push([x, y]);
  }
  return [Math.min(...points.map((p) => p[0])), Math.min(...points.map((p) => p[1]))];
}

/** An icon at 24 px (the app draws them at 20). */
function icon(name, color = 'text') {
  const shape = ICONS[name];
  if (shape === undefined) throw new Error(`unknown icon ${name}`);
  return {
    type: 'frame',
    name: `${name}Icon`,
    width: 24,
    height: 24,
    props: { fill: null, clip: false },
    children: [
      ...shape.strokes.map((d) => {
        const [x, y] = pathOrigin(d);
        return {
          type: 'vector',
          name: 'traço',
          x,
          y,
          props: { path: d, fill: null, stroke: v(color), strokeWeight: 2, strokeCap: 'round', strokeJoin: 'round' },
        };
      }),
      ...shape.dots.map(({ cx, cy, r, filled }) => ({
        type: 'ellipse',
        name: 'círculo',
        x: cx - r,
        y: cy - r,
        width: 2 * r,
        height: 2 * r,
        props: filled ? { fill: v(color) } : { fill: null, stroke: v(color), strokeWeight: 2, strokeAlign: 'center' },
      })),
    ],
  };
}

/** The app icon: a die showing five with a red center pip (public/favicon.svg). */
function die(size) {
  const s = size / 32;
  const pips = [[10, 10], [22, 10], [16, 16], [10, 22], [22, 22]];
  return {
    type: 'frame',
    name: 'Dado',
    width: size,
    height: size,
    props: { fill: '#18263f', cornerRadius: 7 * s },
    children: [
      { type: 'rectangle', name: 'face', x: 5 * s, y: 5 * s, width: 22 * s, height: 22 * s, props: { fill: '#ffffff', cornerRadius: 4.5 * s } },
      ...pips.map(([cx, cy], i) => ({
        type: 'ellipse',
        name: 'pip',
        x: (cx - 2.4) * s,
        y: (cy - 2.4) * s,
        width: 4.8 * s,
        height: 4.8 * s,
        props: { fill: i === 2 ? '#c8382e' : '#18263f' },
      })),
    ],
  };
}

const card = (name, children, props = {}) =>
  column(name, children, {
    fill: v('surface'),
    stroke: v('border'),
    strokeWeight: 1,
    cornerRadius: 16,
    padding: 16,
    gap: 14,
    ...props,
  });

function button(label, { kind = 'primary', iconName, big = false, wrap = false } = {}) {
  const color = { primary: 'on-primary', danger: 'on-danger', ghost: 'text' }[kind];
  const labelProps = wrap ? { sizingH: 'fill', textAlign: 'center' } : {};
  return row(
    label,
    [...(iconName ? [icon(iconName, color)] : []), text(label, big ? 17 : 15, 700, color, labelProps)],
    {
      fill: v({ primary: 'primary', danger: 'danger', ghost: 'surface' }[kind]),
      stroke: kind === 'ghost' ? v('border') : null,
      strokeWeight: 1,
      cornerRadius: 10,
      gap: 8,
      mainAlign: 'center',
      padding: big ? [18, 16, 18, 16] : [12, 16, 12, 16],
    },
  );
}

// A border on the bottom side only: the other sides must be zeroed, or
// they keep the default weight.
const BOTTOM_LINE = { stroke: { $var: 'border' }, strokeTopWeight: 0, strokeRightWeight: 0, strokeLeftWeight: 0, strokeBottomWeight: 1 };

const eyebrow = (label, color = 'text-muted') => text(label.toUpperCase(), 12, 700, color, { letterSpacing: '8%' });

// ---------- Header ----------

function header(desktop, actions) {
  const brand = desktop
    ? row('Marca', [die(24), column('Nome', [text('Bozó Placar', 17, 800, 'on-brand'), text('General Bozó · marcador de partidas', 12, 400, 'on-brand', { opacity: 0.75 })], { sizingH: 'hug', gap: 1 })], { gap: 12, sizingH: 'fill' })
    : row('Marca', [die(28), text('Bozó Placar', 18, 800, 'on-brand')], { gap: 10, sizingH: 'fill' });
  const items = actions.map(([iconName, label]) =>
    row(label, [icon(iconName, 'on-brand'), ...(desktop ? [text(label, 15, 500, 'on-brand')] : [])], { sizingH: 'hug', gap: 6, padding: 8 }),
  );
  return row('Cabeçalho', [brand, ...items], { fill: v('brand'), gap: desktop ? 12 : 4, padding: desktop ? [10, 16, 10, 16] : [12, 12, 12, 16] });
}

const HEADER_SETUP = [['Share', 'Compartilhar'], ['Book', 'Regras'], ['Sun', 'Claro']];
const HEADER_GAME = [['Share', 'Compartilhar'], ['Trash', 'Descartar'], ['Book', 'Regras'], ['Sun', 'Claro']];

/** A full screen; the height hugs the content, as the page scrolls. */
const footerNote = () =>
  column('Rodapé', [text('© 2026 Rodrigo Casara · Código aberto (licença MIT)', 13, 400, 'text-muted', { sizingH: 'fill', textAlign: 'center' })], { padding: [4, 16, 16, 16] });

function screen(name, { desktop = false, actions = HEADER_SETUP, body, bodyProps = {}, footer = !desktop }) {
  const page = [
    header(desktop, actions),
    frame('Conteúdo', body, {
      layout: desktop ? 'horizontal' : 'vertical',
      gap: 16,
      padding: desktop ? [16, 56, 24, 56] : [16, 12, 24, 12],
      sizingH: 'fill',
      sizingV: desktop ? 'fill' : 'hug',
      crossAlign: 'min',
      ...bodyProps,
    }),
  ];
  return {
    type: 'frame',
    name,
    width: desktop ? 1366 : 390,
    height: desktop ? 820 : 844,
    props: { fill: v('bg'), layout: 'vertical', sizingV: desktop ? 'fixed' : 'hug', minHeight: desktop ? null : 844, clip: true, mainAlign: desktop ? 'min' : 'spaceBetween' },
    // The footer (AppFooter.tsx) sits at the bottom when the page is short
    // (spaceBetween, as flex: 1 on #main). The phone frames show the whole
    // page, so they always end with it; the desktop frames are one window
    // high and show it only where the page fits (`footer`).
    children: desktop
      ? [...page, ...(footer ? [footerNote()] : [])]
      : [column('Página', page), footerNote()],
  };
}

// ---------- Example games (the same as scripts/screenshots.mjs) ----------

const face = (category, dice) => ({ kind: 'face', category, dice });
const combo = (category, firstThrow = false) => ({ kind: 'combo', category, firstThrow });
const burn = (category) => ({ kind: 'burn', category });
const players = ['Rodrigo', 'Marina', 'Lucas', 'Ana'];
const plans = [
  [face('F6', 4), combo('F'), face('F2', 2), combo('S'), face('F5', 3), face('F1', 2), combo('Q'), face('F3', 3), burn('B'), face('F4', 3)],
  [combo('S', true), face('F5', 3), combo('Q'), face('F6', 3), face('F4', 2), combo('F', true), face('F1', 3), face('F3', 2), face('F2', 1), burn('B')],
  [face('F3', 3), burn('B'), combo('F'), face('F4', 4), face('F6', 2), burn('S'), face('F5', 2), burn('Q'), face('F1', 1), face('F2', 3)],
  [combo('Q', true), face('F4', 4), burn('F1'), combo('F'), face('F6', 5), face('F2', 2), combo('S'), face('F5', 4), face('F3', 1), combo('B')],
];
const playAll = (config, moves) => moves.reduce((game, move) => play(game, move), createGame(config));
const fourPlayers = { mode: 'boca', players, bozoDeBocaWins: false };
const gameAfter = (turns) =>
  playAll(fourPlayers, Array.from({ length: turns }, (_, t) => plans[t % players.length][Math.floor(t / players.length)]));

const midGame = gameAfter(13);
const finalGame = gameAfter(40);
const plain = (moves) => moves.map((m) => (m.kind === 'combo' ? { ...m, firstThrow: false } : m));
const tieGame = playAll(
  { mode: 'normal', players: ['Bia', 'Caio', 'Duda'], bozoDeBocaWins: false },
  Array.from({ length: 30 }, (_, t) => [plain(plans[0]), plain(plans[0]), plain(plans[2])][t % 3][Math.floor(t / 3)]),
);
const instantGame = playAll({ mode: 'boca', players: ['Ana', 'Bia', 'Caio'], bozoDeBocaWins: true }, [
  face('F6', 5), face('F1', 1), face('F5', 4), combo('Q', true), combo('B', true),
]);

const pts = (n) => (n === 1 ? '1 pt' : `${n} pts`);
const MODE = { normal: 'Normal', boca: 'De Boca' };

// ---------- Setup ----------

function setupScreen(desktop) {
  const modeCard = (title, detail, selected) =>
    column(title, [text(title, 18, 800), text(detail, 13, 400, 'text-muted', { sizingH: 'fill' })], {
      fill: selected ? v('surface-alt') : v('surface'),
      stroke: selected ? v('border-strong') : v('border'),
      strokeWeight: 2,
      cornerRadius: 10,
      padding: [12, 14, 12, 14],
      gap: 4,
    });
  const player = (name, index, last) =>
    row(name, [
      icon('Grip', 'text-muted'),
      text(String(index + 1), 16, 700, 'text-muted'),
      row('Campo', [text(name, 16, 400)], { fill: v('bg'), stroke: v('border'), strokeWeight: 1, cornerRadius: 6, padding: [10, 10, 10, 10] }),
      icon('Up', index === 0 ? 'border' : 'text'),
      icon('Down', last ? 'border' : 'text'),
      icon('Trash', 'text'),
    ], { stroke: v('border'), strokeWeight: 1, cornerRadius: 10, padding: [8, 12, 8, 12], gap: 12 });

  const form = card('Nova partida', [
    text('Nova partida', 26, 800),
    eyebrow('Modo de jogo'),
    row('Modos', [modeCard('Normal', 'F, S, Q e B valem 20, 30, 40 e 50', false), modeCard('De Boca', '+5 pts quando sai no 1º arremesso', true)], { gap: 8, crossAlign: 'min' }),
    row('Bozó de boca vence na hora', [
      frame('Caixa', [], { width: 22, height: 22, fill: v('surface'), stroke: v('border-strong'), strokeWeight: 1.5, cornerRadius: 4 }),
      column('Texto', [text('Bozó de boca vence na hora', 15, 700), text('Regra tradicional opcional: quem fizer Bozó no 1º arremesso ganha a partida.', 13, 400, 'text-muted', { sizingH: 'fill' })], { gap: 2 }),
    ], { fill: v('surface-alt'), cornerRadius: 10, padding: 14, gap: 12, crossAlign: 'min' }),
    eyebrow('Jogadores, na ordem em que jogam'),
    column('Jogadores', players.map((name, i) => player(name, i, i === players.length - 1)), { gap: 6 }),
    button('Adicionar jogador', { kind: 'ghost', iconName: 'Plus' }),
    button('Começar partida', { big: true }),
    text('A partida fica salva só neste navegador, neste aparelho: não aparece em outro celular ou computador.', 13, 400, 'text-muted', { sizingH: 'fill' }),
  ], desktop ? { sizingH: 'fixed', width: 560 } : {});

  const install = card('Instalar', [
    text('Instale o placar para abrir direto da tela inicial, mesmo sem internet.', 14, 400, 'text', { sizingH: 'fill' }),
    button('Instalar o app', { kind: 'ghost', iconName: 'Download' }),
  ], desktop ? { sizingH: 'fixed', width: 560, gap: 10 } : { gap: 10 });

  return screen(desktop ? 'Configuração · desktop' : 'Configuração', {
    desktop,
    body: [form, install],
    bodyProps: desktop ? { layout: 'vertical', crossAlign: 'center' } : {},
  });
}

// ---------- Game ----------

function progress(game, desktop) {
  const state = getState(game);
  const count = game.config.players.length;
  const done = ((state.round - 1) * count + state.playedInRound) / (ROUNDS * count);
  const trackWidth = desktop ? 1160 : 270;
  return card('Rodada', [
    row('Linha', [
      column('Rodada', [text('RODADA', 11, 600, 'text-muted', { letterSpacing: '6%' }), row('n', [text(String(state.round), 30, 800), text(`/${ROUNDS}`, 15, 700, 'text-muted')], { sizingH: 'hug', crossAlign: 'baseline' })], { sizingH: 'hug', gap: 0 }),
      column('Progresso', [
        frame('Trilho', [{ type: 'rectangle', name: 'feito', width: Math.round(trackWidth * done), height: 8, props: { fill: v('total-head'), cornerRadius: 999 } }], { fill: v('surface-sunken'), cornerRadius: 999, width: trackWidth, height: 8, sizingH: 'fill', clip: true, layout: 'horizontal' }),
        text(`${state.playedInRound} de ${count} jogaram nesta rodada · ${MODE[game.config.mode]}`, 13, 400, 'text-muted'),
      ], { gap: 8 }),
    ], { gap: 16 }),
  ], { padding: [12, 14, 12, 14], cornerRadius: 14 });
}

function movePanel(game, desktop) {
  const state = getState(game);
  const who = state.currentPlayer;
  const free = new Set(availableCategories(game));
  const sheetRow = state.sheet[who];
  const selected = 'F6';
  const size = desktop ? 0.8 : 1;

  const categoryButton = (category) => {
    const isSelected = category === selected;
    const isFree = free.has(category);
    const label = isComboCategory(category) ? CATEGORY_LABELS[category].name : `face ${category.slice(1)}`;
    const color = isSelected ? 'on-selected' : isComboCategory(category) ? 'combo-text' : 'text';
    return column(category, [
      text(category, 20 * size + 2, 800, color),
      text(isFree ? label : pts(sheetRow[category] ?? 0), 12 * size + 1, 400, isSelected ? 'on-selected' : 'text-muted'),
    ], {
      fill: isSelected ? v('selected-bg') : v('surface-alt'),
      stroke: isSelected ? null : v('border'),
      strokeWeight: 1,
      cornerRadius: 10,
      crossAlign: 'center',
      padding: [10, 4, 10, 4],
      gap: 2,
      opacity: isFree || isSelected ? 1 : 0.45,
    });
  };
  const grid = (items) =>
    frame('Casas', items, { layout: 'grid', gridColumns: 5, columnTracks: Array(5).fill('1fr'), gap: 8, crossGap: 8, sizingH: 'fill', sizingV: 'hug' });

  const options = [1, 2, 3, 4, 5].map((dice) => {
    const isSelected = dice === 3;
    const points = movePoints({ kind: 'face', category: selected, dice });
    return column(`${dice}`, [
      text(dice === 1 ? '1 dado' : `${dice} dados`, 12 * size + 1, 400, isSelected ? 'on-selected' : 'text-muted'),
      row('pts', [text(String(points), 18 * size + 2, 800, isSelected ? 'on-selected' : 'text'), text('pts', 12 * size + 1, 700, isSelected ? 'on-selected' : 'text')], { sizingH: 'hug', gap: 3, crossAlign: 'baseline' }),
    ], {
      fill: isSelected ? v('selected-bg') : v('surface-alt'),
      stroke: isSelected ? null : v('border'),
      strokeWeight: 1,
      cornerRadius: 10,
      crossAlign: 'center',
      padding: [8, 4, 8, 4],
      gap: 2,
    });
  });
  const last = state.lastMove;

  return card('Jogada', [
    column('Vez de', [
      text('Vez de', 14, 400, 'turn-text'),
      text(game.config.players[who], desktop ? 30 : 40, 800),
      text(`Depois: ${game.config.players[state.nextPlayer]}`, 14, 400, 'turn-text'),
    ], { fill: v('turn-bg'), cornerRadius: 12, padding: [14, 16, 14, 16], gap: 2 }),
    text('1. Casa', 15, 700, 'text-muted'),
    grid(CATEGORIES.map(categoryButton)),
    text(`2. Quantos dados com face ${selected.slice(1)}?`, 15, 700, 'text-muted'),
    grid(options),
    row('Queimar jogada', [icon('Flame', 'text-muted'), text('Queimar jogada', 16, 500, 'text-muted'), text('0', 18, 800, 'text-muted')], {
      fill: v('surface-alt'), stroke: v('border'), strokeWeight: 1, cornerRadius: 10, gap: 10, mainAlign: 'center', padding: 14,
    }),
    button(`Confirmar ${selected} · 3 dados = ${pts(movePoints({ kind: 'face', category: selected, dice: 3 }))}`, { iconName: 'Check', big: true }),
    row('Desfazer', [icon('Undo'), text(`Desfazer ${game.config.players[last.player]}: ${last.move.category} · ${CATEGORY_LABELS[last.move.category].name}`, 14, 400)], {
      sizingH: 'hug', stroke: v('border'), strokeWeight: 1, cornerRadius: 10, gap: 8, padding: [10, 14, 10, 14],
    }),
  ], {
    stroke: v('turn-border'), strokeWeight: 2, gap: 12,
    ...(desktop ? { sizingH: 'fixed', width: 380 } : {}),
  });
}

/** The score sheet: players in columns on a phone, in rows on a wide screen. */
function scoreTable(game, { wide, current = null }) {
  const state = getState(game);
  const names = game.config.players;
  const lastCell = state.lastMove === null ? null : [state.lastMove.player, state.lastMove.move.category];
  const cell = (characters, { fill = v('surface'), color = 'text', weight = 700, width, size = 15, sizingH = 'fill', align = 'center' } = {}) =>
    frame(characters || 'vazio', characters ? [text(characters, size, weight, color)] : [], {
      layout: 'horizontal', mainAlign: align, crossAlign: 'center', padding: [0, 8, 0, 8],
      fill, stroke: v('border'), strokeWeight: 0.5, height: wide ? 40 : 44, sizingV: 'fixed',
      ...(width ? { width, sizingH: 'fixed' } : { sizingH }),
    });
  const headFill = (category) => v(isComboCategory(category) ? 'combo' : 'brand');
  const value = (player, category) => {
    const points = state.sheet[player][category];
    const flash = lastCell !== null && lastCell[0] === player && lastCell[1] === category;
    return cell(points === null ? '' : String(points), {
      color: points === 0 ? 'burned' : 'text',
      weight: points === 0 ? 400 : 700,
      fill: flash ? v('flash') : player === current ? v('turn-bg') : v('surface'),
    });
  };

  let lines;
  if (wide) {
    lines = [
      row('Cabeçalho', [cell('Jogador', { fill: v('brand'), color: 'on-brand', width: 120, align: 'min' }), ...CATEGORIES.map((c) => cell(c, { fill: headFill(c), color: 'on-brand' })), cell('Total', { fill: v('total-head'), color: 'on-total-head', width: 84 })], { gap: 0 }),
      ...names.map((name, p) =>
        row(name, [
          cell(name, { width: 120, align: 'min', fill: p === current ? v('turn-bg') : v('surface') }),
          ...CATEGORIES.map((c) => value(p, c)),
          cell(String(state.totals[p]), { fill: v('total-bg'), color: 'total-text', width: 84 }),
        ], { gap: 0 }),
      ),
    ];
  } else {
    lines = [
      row('Cabeçalho', [cell('', { fill: v('brand'), width: 70 }), ...names.map((n, p) => cell(n, { fill: p === current ? v('total-head') : v('brand'), color: p === current ? 'text' : 'on-brand', size: 14 }))], { gap: 0 }),
      ...CATEGORIES.map((c) =>
        row(c, [cell(c, { fill: headFill(c), color: 'on-brand', width: 70 }), ...names.map((_, p) => value(p, c))], { gap: 0 }),
      ),
      row('Total', [cell('Total', { fill: v('total-head'), color: 'on-total-head', width: 70 }), ...names.map((_, p) => cell(String(state.totals[p]), { fill: v('total-bg'), color: 'total-text', size: 16, weight: 800 }))], { gap: 0 }),
    ];
  }
  return card('Tabela', [column('Folha', lines, { gap: 0, clip: true, cornerRadius: 4 })], { padding: 10, ...(wide ? { sizingH: 'fill' } : {}) });
}

function gameScreen(desktop) {
  const who = getState(midGame).currentPlayer;
  if (!desktop) {
    return screen('Partida', { actions: HEADER_GAME, body: [progress(midGame, false), movePanel(midGame, false), scoreTable(midGame, { wide: false, current: who })] });
  }
  return screen('Partida · desktop', {
    desktop: true,
    footer: true,
    actions: HEADER_GAME,
    body: [
      column('Principal', [progress(midGame, true), row('Lado a lado', [scoreTable(midGame, { wide: true, current: who }), movePanel(midGame, true)], { gap: 16, crossAlign: 'min' })], { gap: 16 }),
    ],
  });
}

// ---------- Result (bars) ----------

function resultScreen(game, name) {
  const state = getState(game);
  const entries = ranking(game);
  const winners = entries.filter((e) => e.position === 1);
  const instant = entries.find((e) => e.instantWin);
  const tiedAt = (position) => entries.filter((e) => e.position === position).length > 1;
  const headline = instant
    ? `${instant.name} venceu com Bozó de boca!`
    : winners.length > 1
      ? `Empate: ${new Intl.ListFormat('pt-BR').format(winners.map((w) => w.name))}`
      : `${winners[0].name} venceu!`;
  const highest = Math.max(1, ...entries.map((e) => e.total));
  const TRACK = 334;
  const badge = (label, muted) =>
    row(label, [text(label.toUpperCase(), 11, 700, muted ? 'text-muted' : 'on-combo', { letterSpacing: '4%' })], {
      sizingH: 'hug', fill: v(muted ? 'surface-sunken' : 'combo'), cornerRadius: 999, padding: [3, 8, 3, 8],
    });

  const cardFor = (e) => {
    const isWinner = e.position === 1;
    const detail = `Faces ${e.faces} · Combinações ${e.combinations}` + (e.burned > 0 ? ` · ${e.burned === 1 ? '1 queimada' : `${e.burned} queimadas`}` : '');
    return column(e.name, [
      row('Linha', [
        text(`${e.position}º`, 18, 800, isWinner ? 'total-text' : 'text-muted'),
        row('Nome', [text(e.name, 18, 700), ...(e.instantWin ? [badge('Bozó de boca', false)] : []), ...(tiedAt(e.position) ? [badge('empate', true)] : [])], { gap: 6 }),
        text(String(e.total), 24, 800, isWinner ? 'total-text' : 'text'),
        text(e.total === 1 ? 'pt' : 'pts', 13, 600, 'text-muted'),
      ], { gap: 10, crossAlign: 'baseline' }),
      frame('Barra', [
        { type: 'rectangle', name: 'Faces', width: Math.max(1, Math.round((TRACK * e.faces) / highest)), height: 10, props: { fill: v('chart-faces') } },
        { type: 'rectangle', name: 'Combinações', width: Math.max(1, Math.round((TRACK * e.combinations) / highest)), height: 10, props: { fill: v('combo') } },
      ], { layout: 'horizontal', fill: v('surface-sunken'), cornerRadius: 999, clip: true, width: TRACK, height: 10, sizingH: 'fill', sizingV: 'fixed' }),
      text(detail, 13, 400, 'text-muted'),
    ], {
      fill: v(isWinner ? 'total-bg' : 'surface'), stroke: v(isWinner ? 'total-head' : 'border'), strokeWeight: isWinner ? 2 : 1,
      cornerRadius: 10, padding: [12, 14, 12, 14], gap: 8,
    });
  };
  const key = (token) => ({ type: 'rectangle', name: token, width: 10, height: 10, props: { fill: v(token), cornerRadius: 2 } });

  return screen(name, {
    body: [
      column('Título', [
        eyebrow(`Fim de jogo · ${MODE[game.config.mode]} · ${state.instantWinner === null ? `${state.round} rodadas` : `rodada ${state.round}`}`),
        text(headline, 32, 800, 'text', { sizingH: 'fill' }),
      ], { gap: 2, padding: [0, 4, 0, 4] }),
      column('Classificação', entries.map(cardFor), { gap: 10 }),
      row('Legenda', [key('chart-faces'), text('Faces (F1–F6)', 13, 400, 'text-muted'), frame('', [], { width: 4, height: 1 }), key('combo'), text('Combinações (F, S, Q, B)', 13, 400, 'text-muted')], { gap: 6 }),
      column('Ações', [
        button('Revanche (mesmos jogadores)', { big: true }),
        button('Compartilhar resultado', { kind: 'ghost', iconName: 'Share' }),
        button('Nova configuração', { kind: 'ghost' }),
        text('Ver a tabela completa', 15, 600, 'text-muted', { textDecoration: 'underline', textAlign: 'center', sizingH: 'fill' }),
      ], { gap: 8 }),
      scoreTable(game, { wide: false }),
    ],
  });
}

// ---------- Saved games and confirmations ----------

/** At startup: a saved game to resume, or one that could not be read. */
function savedGameScreen(kind) {
  const body =
    kind === 'resume'
      ? [
          text('Partida em andamento', 26, 800),
          text(`${players.join(', ')}\nDe Boca · rodada ${getState(midGame).round} de ${ROUNDS} · salva em 04/12/2026, 18:30`, 16, 400, 'text-muted', { sizingH: 'fill', lineHeight: '145%' }),
          button('Continuar partida', { big: true }),
          button('Descartar e começar nova', { kind: 'ghost', iconName: 'Trash' }),
        ]
      : [
          text('Não deu para recuperar a partida salva', 26, 800, 'text', { sizingH: 'fill' }),
          text('Os dados salvos estão incompletos.', 16, 400),
          button('Descartar dados salvos', { kind: 'danger', iconName: 'Trash', big: true }),
        ];
  return screen(kind === 'resume' ? 'Partida salva' : 'Partida salva inválida', { body: [card('Cartão', body)] });
}

/** The confirmation before discarding a game, over the dimmed game screen. */
function discardDialog() {
  return {
    type: 'frame',
    name: 'Descartar partida',
    width: 390,
    height: 844,
    props: { fill: v('bg'), clip: true },
    children: [
      { ...gameScreen(false), name: 'Partida (fundo)', x: 0, y: 0 },
      { type: 'rectangle', name: 'Fundo escurecido', x: 0, y: 0, width: 390, height: 844, props: { fill: '#0f1522', opacity: 0.55 } },
      {
        ...column('Diálogo', [
          row('Título', [text('Descartar esta partida?', 18, 800, 'text', { sizingH: 'fill' }), icon('Close', 'text-muted')], { padding: [16, 16, 14, 20], ...BOTTOM_LINE }),
          column('Texto', [
            text('A pontuação será apagada deste aparelho e não poderá ser recuperada.', 16, 400, 'text', { sizingH: 'fill', lineHeight: '145%' }),
            row('Botões', [
              frame('', [], { sizingH: 'fill', height: 1 }),
              { ...button('Cancelar', { kind: 'ghost' }), props: { ...button('Cancelar', { kind: 'ghost' }).props, sizingH: 'hug' } },
              { ...button('Descartar', { kind: 'danger' }), props: { ...button('Descartar', { kind: 'danger' }).props, sizingH: 'hug' } },
            ], { gap: 8 }),
          ], { gap: 20, padding: [16, 20, 20, 20] }),
        ], { fill: v('surface'), cornerRadius: 16, clip: true, gap: 0, sizingH: 'fixed', width: 350 }),
        x: 20,
        y: 300,
      },
    ],
  };
}

// ---------- Rules ----------

function rulesScreen() {
  const { comboPoints, bocaBonus } = DEFAULT_RULES;
  const forming = {
    F: 'Uma trinca e um par (ex.: 3-3-3 e 5-5).',
    S: 'Sequência com os 5 dados (1-2-3-4-5 ou 2-3-4-5-6).',
    Q: 'Quatro dados com o mesmo número (ex.: 6-6-6-6-2).',
    B: 'Os cinco dados com o mesmo número.',
  };
  const heading = (label) => text(label.toUpperCase(), 13, 800, 'combo-text', { letterSpacing: '6%' });
  // Column widths; the table is 330 wide (390 − the dialog's margins and padding).
  const TABLE = { width: 330, casa: 64, normal: 62, boca: 52 };
  const tcell = (children, { width, head = false, align = 'min' } = {}) =>
    frame('célula', children, {
      layout: 'vertical', crossAlign: align, padding: [8, 8, 8, 8], gap: 2,
      ...(width ? { width, sizingH: 'fixed' } : { sizingH: 'fill' }), sizingV: 'hug',
    });
  const trow = (cells, head = false) =>
    row('linha', cells, { gap: 0, crossAlign: 'min', fill: head ? v('brand') : null, ...BOTTOM_LINE });
  const table = column('Pontuação', [
    trow([tcell([text('Casa', 13, 700, 'on-brand')], { width: TABLE.casa, head: true }), tcell([text('Como formar', 13, 700, 'on-brand')], { head: true }), tcell([text('Normal', 13, 700, 'on-brand')], { width: TABLE.normal, head: true, align: 'center' }), tcell([text('Boca', 13, 700, 'on-brand')], { width: TABLE.boca, head: true, align: 'center' })], true),
    trow([tcell([text('F1 a F6', 13, 700)], { width: TABLE.casa }), tcell([text('Soma só os dados iguais à face escolhida (ex.: três dados 4 em F4 = 12).', 13, 400, 'text', { sizingH: 'fill' })]), tcell([text('Soma', 13, 700)], { width: TABLE.normal, align: 'center' }), tcell([text('—', 13, 700)], { width: TABLE.boca, align: 'center' })]),
    ...COMBO_CATEGORIES.map((c) =>
      trow([
        tcell([text(c, 14, 800, 'combo-text'), text(CATEGORY_LABELS[c].name, 11, 400, 'combo-text')], { width: TABLE.casa }),
        tcell([text(forming[c], 13, 400, 'text', { sizingH: 'fill' })]),
        tcell([text(String(comboPoints[c]), 13, 700)], { width: TABLE.normal, align: 'center' }),
        tcell([text(String(comboPoints[c] + bocaBonus), 13, 700)], { width: TABLE.boca, align: 'center' }),
      ]),
    ),
    // Column lines: cells only hug their text, so a cell's own stroke would
    // stop short of the row's tallest cell. Lines over the whole table
    // instead, longer than it and clipped by it (a stretch constraint takes
    // the table's height before its rows are laid out).
    ...[TABLE.casa, TABLE.width - TABLE.normal - TABLE.boca, TABLE.width - TABLE.boca].map((x) => ({
      type: 'rectangle',
      name: 'divisória',
      x,
      y: 0,
      width: 1,
      height: 2000,
      props: { fill: v('border'), absolute: true },
    })),
  ], { gap: 0, fill: v('surface'), stroke: v('border'), strokeWeight: 1, clip: true });
  const detail = (title, body) => column(title, [text(title, 14, 700), text(body, 14, 400, 'text', { sizingH: 'fill', lineHeight: '145%' })], { gap: 2 });

  const dialog = column('Regras do General Bozó', [
    row('Título', [text('Regras do General Bozó', 18, 800, 'text', { sizingH: 'fill' }), icon('Close', 'text-muted')], { padding: [16, 16, 14, 20], ...BOTTOM_LINE }),
    column('Texto', [
      heading('Como jogar'),
      text(`A partida tem ${ROUNDS} rodadas, com 5 dados e um copo. Na sua vez, o jogador tem até 3 lançamentos: no 1º joga os 5 dados; no 2º e no 3º pode separar os dados que quer manter e relançar o resto. Ao terminar, anota os pontos numa casa livre.`, 14, 400, 'text', { sizingH: 'fill', lineHeight: '145%' }),
      heading('Pontuação'),
      table,
      heading('Detalhes'),
      detail('Jogada de boca', `No modo De Boca, Full, Seguida, Quadra ou Bozó feitos logo no 1º arremesso valem +${bocaBonus} pontos.`),
      detail('Pedir baixo', 'Valem as faces de baixo dos dados. Precisa ser anunciado antes de levantar o copo.'),
      detail('Queimar jogada (0 pts)', 'Sem combinação livre depois dos 3 lançamentos, o jogador escolhe uma casa vazia e marca 0.'),
      detail('Fim de jogo', 'Vence o maior total. Empatados dividem a posição, e a seguinte é pulada: com dois empatados em 1º, o próximo fica em 3º.'),
      button('Regras e folha de pontuação (PDF para imprimir)', { kind: 'ghost', iconName: 'Download', wrap: true }),
    ], { gap: 12, padding: [16, 20, 20, 20] }),
  ], { fill: v('surface'), cornerRadius: 16, gap: 0, clip: true });

  return {
    type: 'frame',
    name: 'Regras',
    width: 390,
    height: 844,
    props: { fill: v('bg'), layout: 'vertical', sizingV: 'hug', clip: true },
    children: [header(false, HEADER_SETUP), frame('Fundo', [dialog], { layout: 'vertical', padding: [16, 10, 16, 10], sizingH: 'fill', sizingV: 'hug' })],
  };
}

// ---------- Link preview (Open Graph, 1200×630) ----------

function sharePreview() {
  const chip = (label) =>
    row(label, [text(label, 20, 600, 'on-brand')], { sizingH: 'hug', fill: v('brand-soft'), cornerRadius: 999, padding: [10, 18, 10, 18] });
  const state = getState(finalGame);
  const entries = ranking(finalGame).slice(0, 3);
  const cell = (label, fill, color, width = 30, weight = 700) =>
    frame(label || 'vazio', [text(label, 12, weight, color)], {
      fill, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center', width, height: 30, sizingH: 'fixed', sizingV: 'fixed', stroke: '#c9d1de', strokeWeight: 0.5,
    });
  // Fixed colors: the image is the same whatever theme the viewer uses.
  const sheet = column('Folha', [
    row('Cabeçalho', [cell('Nome', '#18263f', 'on-brand', 86), ...CATEGORIES.map((c) => cell(c, isComboCategory(c) ? '#c8382e' : '#18263f', 'on-brand')), cell('TOTAL', '#e07b10', 'on-brand', 54)], { sizingH: 'hug', gap: 0 }),
    ...entries.map((e) =>
      row(e.name, [
        cell(e.name, '#ffffff', 'text', 86, 600),
        ...CATEGORIES.map((c) => cell(String(state.sheet[e.player][c] ?? ''), '#ffffff', 'text', 30, 500)),
        cell(String(e.total), '#fdf6dc', 'total-text', 54, 800),
      ], { sizingH: 'hug', gap: 0 }),
    ),
  ], { sizingH: 'hug', gap: 0, fill: '#ffffff', cornerRadius: 12, clip: true, stroke: '#0b1424', strokeWeight: 2 });

  return {
    type: 'frame',
    name: 'og.png',
    width: 1200,
    height: 630,
    props: { fill: '#18263f', layout: 'vertical', mainAlign: 'center', crossAlign: 'center', gap: 40, padding: [56, 72, 56, 72], clip: true },
    children: [
      row('Marca', [die(96), column('Textos', [text('Bozó Placar', 76, 800, 'on-brand'), text('O placar do General Bozó, no celular.', 30, 500, 'on-brand', { opacity: 0.8 })], { sizingH: 'hug', gap: 6 })], { sizingH: 'hug', gap: 28 }),
      sheet,
      row('Selos', [chip('Funciona offline'), chip('Sem cadastro'), chip('Instale no celular')], { sizingH: 'hug', gap: 12 }),
    ],
  };
}

// ---------- Token swatches ----------

function tokenSheet(mode) {
  const swatch = (token) =>
    row(token, [
      frame('cor', [], { width: 40, height: 40, fill: v(token), cornerRadius: 8, stroke: v('border'), strokeWeight: 1 }),
      column('nome', [text(`--color-${token}`, 14, 700), text(mode === 'Claro' ? light[token] : dark[token], 12, 400, 'text-muted')], { gap: 2 }),
    ], { gap: 12, width: 300, sizingH: 'fixed' });
  return {
    type: 'frame',
    name: `Tokens · ${mode}`,
    width: 680,
    height: 100,
    props: { fill: v('bg'), layout: 'vertical', sizingV: 'hug', padding: 32, gap: 20 },
    children: [
      text(`Tokens de cor · tema ${mode.toLowerCase()}`, 24, 800),
      text('Variáveis da coleção "Tema", geradas de src/styles/theme.css.', 14, 400, 'text-muted'),
      frame('Amostras', TOKENS.map(swatch), { layout: 'horizontal', wrap: true, gap: 12, crossGap: 14, sizingH: 'fill', sizingV: 'hug' }),
    ],
  };
}

// ---------- Pages ----------

cmd('variable.createCollection', { name: 'Tema', modes: ['Claro', 'Escuro'] });
for (const token of TOKENS) {
  cmd('variable.create', { collection: 'Tema', name: token, type: 'color', values: { Claro: light[token], Escuro: dark[token] } });
}

const pages = [
  ['Tokens', [[tokenSheet('Claro'), 'Claro'], [tokenSheet('Escuro'), 'Escuro']]],
  ['Configuração', [[setupScreen(false), 'Claro'], [setupScreen(false), 'Escuro'], [setupScreen(true), 'Claro']]],
  ['Partida', [[gameScreen(false), 'Claro'], [gameScreen(false), 'Escuro'], [gameScreen(true), 'Claro'], [gameScreen(true), 'Escuro']]],
  ['Resultado', [
    [resultScreen(finalGame, 'Resultado'), 'Claro'],
    [resultScreen(finalGame, 'Resultado'), 'Escuro'],
    [resultScreen(tieGame, 'Resultado · empate'), 'Claro'],
    [resultScreen(instantGame, 'Resultado · Bozó de boca'), 'Claro'],
  ]],
  ['Regras', [[rulesScreen(), 'Claro'], [rulesScreen(), 'Escuro']]],
  ['Partida salva', [
    [savedGameScreen('resume'), 'Claro'],
    [savedGameScreen('invalid'), 'Claro'],
    [discardDialog(), 'Claro'],
    [discardDialog(), 'Escuro'],
  ]],
  ['Compartilhamento', [[sharePreview(), 'Claro']]],
];

pages.forEach(([pageName, frames], index) => {
  if (index === 0) cmd('page.rename', { name: pageName });
  else cmd('page.add', { name: pageName });
  let x = 0;
  for (const [node, mode] of frames) {
    const name = mode === 'Escuro' && pageName !== 'Tokens' ? `${node.name} · escuro` : node.name;
    cmd('node.create', { ...node, name, x, y: 0 });
    // The new frame is the selection: dark frames switch the variables' mode.
    if (mode === 'Escuro') cmd('variable.setMode', { collection: 'Tema', mode: 'Escuro' });
    if (pageName === 'Compartilhamento') cmd('file.export', { format: 'png', scale: 1, path: root('public/og.png') });
    x += node.width + 80;
  }
});

process.stdout.write(`${JSON.stringify(script)}\n`);
