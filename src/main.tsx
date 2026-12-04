import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';

import './styles/theme.css';
import './styles/app.css';
import { App } from './ui/App.tsx';

const root = document.getElementById('root');
if (root === null) throw new Error('index.html is missing #root');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Precaches the app for offline use. Updates install in the background and
// apply on the next load; the game itself is saved, so nothing is lost.
registerSW({ immediate: true });
