import { useState, type FormEvent } from 'react';

import { DEFAULT_RULES, type GameConfig, type Mode } from '../../domain/index.ts';
import type { LastSetup } from '../../storage/persistence.ts';
import { InstallHint } from '../components/InstallHint.tsx';
import { PlayerList, type PlayerEntry } from '../components/PlayerList.tsx';

interface SetupScreenProps {
  lastSetup: LastSetup | null;
  persistent: boolean;
  onStart: (config: GameConfig) => void;
}

const defaultName = (index: number) => `Jogador ${index + 1}`;

/** Ids only need to be unique within the page's lifetime. */
let lastId = 0;
const entry = (name: string): PlayerEntry => ({ id: ++lastId, name });

export function SetupScreen({ lastSetup, persistent, onStart }: SetupScreenProps) {
  const [mode, setMode] = useState<Mode>(lastSetup?.mode ?? 'normal');
  const [bozoDeBocaWins, setBozoDeBocaWins] = useState(lastSetup?.bozoDeBocaWins ?? false);
  const [players, setPlayers] = useState<PlayerEntry[]>(() =>
    (lastSetup?.players ?? ['', '']).map((name) => entry(name)),
  );

  const names = players.map((player, index) => player.name.trim() || defaultName(index));
  const duplicates = new Set(names.filter((name, index) => names.indexOf(name) !== index));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (duplicates.size > 0) return;
    onStart({ mode, players: names, bozoDeBocaWins: mode === 'boca' && bozoDeBocaWins });
  };

  const bonus = DEFAULT_RULES.bocaBonus;

  return (
    <main className="screen screen--narrow">
      <form className="card setup" onSubmit={submit}>
        <h1 className="screen__title">Nova partida</h1>

        <fieldset className="setup__section">
          <legend className="setup__label">Modo de jogo</legend>
          <div className="segmented" role="radiogroup">
            {(
              [
                ['normal', 'Normal', 'F, S, Q e B valem 20, 30, 40 e 50'],
                ['boca', 'De Boca', `+${bonus} pts quando sai no 1º arremesso`],
              ] as const
            ).map(([value, title, hint]) => (
              <label key={value} className={mode === value ? 'segmented__option is-selected' : 'segmented__option'}>
                <input
                  type="radio"
                  name="mode"
                  value={value}
                  checked={mode === value}
                  onChange={() => setMode(value)}
                />
                <span className="segmented__title">{title}</span>
                <span className="segmented__hint">{hint}</span>
              </label>
            ))}
          </div>
          {mode === 'boca' && (
            <label className="switch">
              <input
                type="checkbox"
                checked={bozoDeBocaWins}
                onChange={(event) => setBozoDeBocaWins(event.target.checked)}
              />
              <span>
                <strong>Bozó de boca vence na hora</strong>
                <small>Regra tradicional opcional: quem fizer Bozó no 1º arremesso ganha a partida.</small>
              </span>
            </label>
          )}
        </fieldset>

        <fieldset className="setup__section">
          <legend className="setup__label">Jogadores, na ordem em que jogam</legend>
          <PlayerList
            players={players}
            onChange={setPlayers}
            onAdd={() => setPlayers([...players, entry('')])}
            defaultName={defaultName}
          />
          {duplicates.size > 0 && (
            <p className="form-error" role="alert">
              Nomes repetidos: {[...duplicates].join(', ')}. Use nomes diferentes para não confundir o placar.
            </p>
          )}
        </fieldset>

        <button type="submit" className="button button--primary button--big" disabled={duplicates.size > 0}>
          Começar partida
        </button>

        <p className="note">
          {persistent
            ? 'A partida fica salva só neste navegador, neste aparelho: não aparece em outro celular ou computador.'
            : 'Este navegador não permite salvar dados: se a página for fechada, a partida se perde.'}
        </p>

        <InstallHint />
      </form>
    </main>
  );
}
