import { useEffect, useState } from 'react';

import {
  ROUNDS,
  createGame,
  getState,
  play,
  rematch,
  undo,
  type Game,
  type GameConfig,
  type Move,
} from '../domain/index.ts';
import {
  clearGame,
  loadGame,
  loadLastSetup,
  saveGame,
  saveLastSetup,
  type LastSetup,
} from '../storage/persistence.ts';
import { browserStore } from '../storage/store.ts';
import { AppHeader } from './components/AppHeader.tsx';
import { AppFooter } from './components/AppFooter.tsx';
import { ConfirmDialog } from './components/Dialog.tsx';
import { TrashIcon } from './components/Icons.tsx';
import { RulesDialog } from './components/RulesDialog.tsx';
import { ToastRegion } from './components/ToastRegion.tsx';
import { formatDateTime, MODE_LABELS } from './format.ts';
import { useTheme } from './hooks/useTheme.ts';
import { useToast } from './hooks/useToast.ts';
import { GameScreen } from './screens/GameScreen.tsx';
import { ResultScreen } from './screens/ResultScreen.tsx';
import { SetupScreen } from './screens/SetupScreen.tsx';
import { APP_SHARE_TEXT, appUrl, resultShareText, shareOrCopy } from './share.ts';

/** What was found in storage at startup, until the user decides about it. */
type Boot =
  | { kind: 'resume'; game: Game; savedAt: Date }
  | { kind: 'invalid'; reason: string }
  | null;

type Confirm = 'discard-current' | 'discard-saved' | null;

const { store, persistent } = browserStore();

function bootFromStorage(): Boot {
  const loaded = loadGame(store);
  if (loaded.status === 'ok') return { kind: 'resume', game: loaded.game, savedAt: loaded.savedAt };
  if (loaded.status === 'invalid') return { kind: 'invalid', reason: loaded.reason };
  return null;
}

export function App() {
  const theme = useTheme(store);
  const [boot, setBoot] = useState<Boot>(bootFromStorage);
  const [game, setGame] = useState<Game | null>(null);
  const [lastSetup, setLastSetup] = useState<LastSetup | null>(() => loadLastSetup(store));
  const [rulesOpen, setRulesOpen] = useState(false);
  const [toast, showToast] = useToast();

  /** Shares through the system sheet; where there is none, copies and says so. */
  const share = async (text: string, copied: string) => {
    const outcome = await shareOrCopy({ title: 'Bozó Placar', text, url: appUrl() });
    if (outcome === 'copied') showToast(copied);
    if (outcome === 'failed') showToast('Não foi possível compartilhar neste navegador');
  };
  const [confirm, setConfirm] = useState<Confirm>(null);

  // Autosave after every change. Discarding clears storage explicitly, so
  // a null game never erases anything by itself.
  useEffect(() => {
    if (game !== null) saveGame(store, game);
  }, [game]);

  const start = (config: GameConfig) => {
    const setup = { mode: config.mode, players: config.players, bozoDeBocaWins: config.bozoDeBocaWins };
    saveLastSetup(store, setup);
    setLastSetup(setup);
    setGame(createGame(config));
  };

  const discard = () => {
    clearGame(store);
    setGame(null);
    setBoot(null);
    setConfirm(null);
  };

  const playing = game !== null && getState(game).status === 'playing';

  let screen;
  if (boot?.kind === 'resume') {
    const saved = getState(boot.game);
    screen = (
      <main className="screen screen--narrow">
        <section className="card boot" aria-labelledby="boot-title">
          <h1 id="boot-title" className="screen__title">
            {saved.status === 'finished' ? 'Última partida (encerrada)' : 'Partida em andamento'}
          </h1>
          <p className="boot__summary">
            {boot.game.config.players.join(', ')}
            <br />
            {MODE_LABELS[boot.game.config.mode]} ·{' '}
            {saved.status === 'finished' ? 'encerrada' : `rodada ${saved.round} de ${ROUNDS}`} · salva em{' '}
            {formatDateTime(boot.savedAt)}
          </p>
          <button
            type="button"
            className="button button--primary button--big"
            onClick={() => {
              setGame(boot.game);
              setBoot(null);
            }}
          >
            {saved.status === 'finished' ? 'Ver resultado' : 'Continuar partida'}
          </button>
          <button type="button" className="button button--ghost" onClick={() => setConfirm('discard-saved')}>
            <TrashIcon /> Descartar e começar nova
          </button>
        </section>
      </main>
    );
  } else if (boot?.kind === 'invalid') {
    screen = (
      <main className="screen screen--narrow">
        <section className="card boot" aria-labelledby="boot-title">
          <h1 id="boot-title" className="screen__title">
            Não deu para recuperar a partida salva
          </h1>
          <p>{boot.reason}</p>
          <button type="button" className="button button--danger button--big" onClick={() => setConfirm('discard-saved')}>
            <TrashIcon /> Descartar dados salvos
          </button>
        </section>
      </main>
    );
  } else if (game === null) {
    screen = <SetupScreen lastSetup={lastSetup} persistent={persistent} onStart={start} />;
  } else if (playing) {
    screen = (
      <GameScreen
        game={game}
        onPlay={(move: Move) => setGame(play(game, move))}
        onUndo={() => setGame(undo(game))}
      />
    );
  } else {
    screen = (
      <ResultScreen
        game={game}
        onRematch={() => setGame(rematch(game))}
        onNewSetup={() => setGame(null)}
        onUndo={() => setGame(undo(game))}
        onShare={() => {
          void share(resultShareText(game), 'Resultado copiado');
        }}
      />
    );
  }

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Ir para o conteúdo
      </a>
      <AppHeader
        themePreference={theme.preference}
        onCycleTheme={theme.cycle}
        onOpenRules={() => setRulesOpen(true)}
        onShare={() => {
          void share(APP_SHARE_TEXT, 'Link copiado');
        }}
      >
        {playing && boot === null && (
          <button type="button" className="header-button" onClick={() => setConfirm('discard-current')}>
            <TrashIcon />
            <span className="header-button__label">Descartar</span>
          </button>
        )}
      </AppHeader>
      <div id="main">{screen}</div>
      <AppFooter />

      <ToastRegion toast={toast} />
      <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} />
      <ConfirmDialog
        open={confirm !== null}
        title={confirm === 'discard-current' ? 'Descartar esta partida?' : 'Descartar a partida salva?'}
        message={<p>A pontuação será apagada deste aparelho e não poderá ser recuperada.</p>}
        confirmLabel="Descartar"
        danger
        onConfirm={discard}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
