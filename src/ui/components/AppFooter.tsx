/** Where the code lives; the footer links to it. */
const REPOSITORY_URL = 'https://github.com/Casara/bozo-placar';

/**
 * Authorship and license, at the end of every screen. The year and the name
 * are the ones in LICENSE.
 */
export function AppFooter() {
  return (
    <footer className="app-footer">
      © 2026 Rodrigo Casara ·{' '}
      <a href={REPOSITORY_URL} target="_blank" rel="noopener noreferrer">
        Código aberto
      </a>{' '}
      (licença MIT)
    </footer>
  );
}
