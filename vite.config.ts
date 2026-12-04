/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves a project site from a subdirectory named after the
// repository (https://<user>.github.io/bozo-placar/), so every asset URL,
// the manifest's start_url/scope and the service worker's scope all hang
// off this one value. Renaming the repository means changing it here.
const base = '/bozo-placar/';
// The published address. Link previews (Open Graph) need absolute URLs,
// which index.html gets from this value through %SITE_URL%.
const siteUrl = `https://casara.github.io${base}`;

const siteUrlInHtml: Plugin = {
  name: 'site-url-in-html',
  transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', siteUrl),
};

export default defineConfig({
  base,
  plugins: [
    react(),
    siteUrlInHtml,
    VitePWA({
      registerType: 'autoUpdate',
      // Everything the game needs is static and small: precache it all so
      // the app works offline from the first visit on.
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,pdf}'],
        navigateFallback: `${base}index.html`,
        // The link-preview image is fetched by other sites, never by the app.
        globIgnores: ['og.png'],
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
        // Android paints its launch splash with this color. The manifest
        // allows a single color for both themes, so it is the brand navy
        // (the header's color in both), not the light theme's paper, which
        // flashed before a dark-theme app.
        background_color: '#18263f',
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
