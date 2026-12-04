import type { ReactNode } from 'react';

import type { ThemePreference } from '../../storage/theme.ts';
import { AutoThemeIcon, BookIcon, MoonIcon, ShareIcon, SunIcon } from './Icons.tsx';

const THEME_UI: Readonly<Record<ThemePreference, { label: string; icon: ReactNode }>> = {
  light: { label: 'Claro', icon: <SunIcon /> },
  dark: { label: 'Escuro', icon: <MoonIcon /> },
  system: { label: 'Sistema', icon: <AutoThemeIcon /> },
};

interface AppHeaderProps {
  themePreference: ThemePreference;
  onCycleTheme: () => void;
  onOpenRules: () => void;
  onShare: () => void;
  /** Extra buttons for the current screen (e.g. discard during a game). */
  children?: ReactNode;
}

export function AppHeader({ themePreference, onCycleTheme, onOpenRules, onShare, children }: AppHeaderProps) {
  const theme = THEME_UI[themePreference];
  return (
    <header className="app-header">
      <div className="app-header__brand">
        <img className="app-header__logo" src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width="32" height="32" />
        <div>
          <span className="app-header__name">Bozó Placar</span>
          <span className="app-header__tagline">General Bozó · marcador de partidas</span>
        </div>
      </div>
      <nav className="app-header__actions" aria-label="Opções">
        <button type="button" className="header-button" onClick={onShare}>
          <ShareIcon />
          <span className="header-button__label">Compartilhar</span>
        </button>
        {children}
        <button type="button" className="header-button" onClick={onOpenRules}>
          <BookIcon />
          <span className="header-button__label">Regras</span>
        </button>
        <button
          type="button"
          className="header-button"
          onClick={onCycleTheme}
          aria-label={`Tema: ${theme.label}. Tocar para trocar.`}
          title={`Tema: ${theme.label}`}
        >
          {theme.icon}
          <span className="header-button__label">{theme.label}</span>
        </button>
      </nav>
    </header>
  );
}
