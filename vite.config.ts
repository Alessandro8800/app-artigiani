import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // './' fa funzionare l'app anche dentro una sottocartella (es. GitHub Pages)
  base: './',
  // Pagina principale = la prova grafica (index.html).
  // La prima versione resta in .../prima-versione/ (con i suoi dati), il vecchio link della prova porta alla principale.
  build: {
    rollupOptions: {
      input: { app: 'index.html', primaVersione: 'prima-versione/index.html', vecchioLink: 'prove/prima-pagina.html', scarica: 'scarica/index.html' },
    },
  },
  plugins: [
    preact(),
    // (10/12) La pagina /scarica/ ha già i suoi collegamenti (../manifest, ../sw.js): togliamo quelli aggiunti da VitePWA,
    // che lì punterebbero a ./manifest.webmanifest e ./registerSW.js, file che in /scarica/ non esistono
    { name: 'scarica-senza-doppioni', apply: 'build', enforce: 'post', generateBundle(_, bundle) {
      const f = bundle['scarica/index.html'];
      if (f && f.type === 'asset') f.source = String(f.source)
        .replace('<link rel="manifest" href="./manifest.webmanifest">', '')
        .replace('<script id="vite-plugin-pwa:register-sw" src="./registerSW.js"></script>', '');
    } },
    VitePWA({
      registerType: 'autoUpdate',
      // Queste pagine non devono essere sostituite dalla principale quando si aprono dal link
      // (4/12) sw-notifiche.js: cosa succede toccando una notifica (e, col server, le notifiche ad app chiusa)
      // (10/12) anche /scarica/, la pagina per installare l'app
      // (10/12) anche i caratteri (.woff2), così l'app ha le sue scritte anche senza internet
      workbox: { globPatterns: ['**/*.{js,css,html,woff2}'], navigateFallbackDenylist: [/\/prove\//, /\/prima-versione\//, /\/scarica\//, /\.json$/], importScripts: ['sw-notifiche.js'] },
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png', 'icon.svg', 'badge-96x96.png'],
      manifest: {
        name: 'Dimmelo',
        short_name: 'Dimmelo',
        description: 'L’agenda a voce dei giardinieri: lavori, pagamenti, preventivi',
        lang: 'it',
        start_url: './',
        scope: './',
        display: 'standalone',
        // (10/12) L'app tra le scelte di "Condividi" per la copia dei dati (WhatsApp, Gmail, File): vedi sw-notifiche.js
        share_target: {
          action: './condividi', method: 'POST', enctype: 'multipart/form-data',
          params: { title: 'title', text: 'text', files: [{ name: 'copia', accept: ['text/plain', 'application/json', 'application/octet-stream', 'text/vcard', 'text/x-vcard', '.txt', '.json', '.vcf'] }] },
        },
        orientation: 'portrait',
        background_color: '#0b0b0b',
        theme_color: '#0b0b0b',   // (7/12) lo sfondo scuro dell'app (prima il verde della prima versione)
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
