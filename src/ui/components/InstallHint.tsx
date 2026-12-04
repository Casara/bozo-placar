import { useInstallPrompt } from '../hooks/useInstallPrompt.ts';
import { DownloadIcon, ShareIcon } from './Icons.tsx';

/** Offers to install the app (PWA); renders nothing once installed. */
export function InstallHint() {
  const { option, install } = useInstallPrompt();

  if (option === 'prompt') {
    return (
      <div className="install-hint">
        <p>Instale o placar para abrir direto da tela inicial, mesmo sem internet.</p>
        <button
          type="button"
          className="button button--ghost"
          onClick={() => {
            void install();
          }}
        >
          <DownloadIcon /> Instalar o Bozó Placar
        </button>
      </div>
    );
  }

  if (option === 'ios-instructions') {
    return (
      <div className="install-hint">
        <p>
          Para instalar no iPhone ou iPad: toque em <ShareIcon /> <strong>Compartilhar</strong> e depois em{' '}
          <strong>Adicionar à Tela de Início</strong>.
        </p>
      </div>
    );
  }

  return null;
}
