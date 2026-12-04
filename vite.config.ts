/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves a project site from a subdirectory named after the
// repository (https://<user>.github.io/bozo-placar/), so every asset URL,
// the manifest's start_url/scope and the service worker's scope all hang
// off this one value. Renaming the repository means changing it here.
const base = '/bozo-placar/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Everything the game needs is static and small: precache it all so
      // the app works offline from the first visit on.
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,pdf}'],
        navigateFallback: `${base}index.html`,
      },
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png', 'regras-general-bozo.pdf'],
      manifest: {
        name: 'Bozó Placar',
        short_name: 'Bozó',
        description: 'General Bozó: marcador de partidas presenciais.',
        lang: 'pt-BR',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'any',
        theme_color: '#18263f',
        background_color: '#f6f3ea',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
