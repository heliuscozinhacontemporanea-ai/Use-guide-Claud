import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const APP_SOURCE_DIR = `${path.resolve(__dirname, 'src')}${path.sep}`;
const I18N_INIT_MODULE = path.resolve(__dirname, 'src/shared/i18n/config.ts');

// Os arquivos de `/assets` ficam 1 ano no cache do navegador (firebase.json). Num arquivo só, cada
// deploy faria quem volta baixar as bibliotecas de novo; separadas do código do app, elas mudam só
// quando a versão muda.
const LIBRARY_CHUNKS = [
  {
    name: 'lib-react',
    test: /[\\/]node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/,
  },
  { name: 'lib-firebase', test: /[\\/]node_modules[\\/](@firebase|firebase|idb|tslib)[\\/]/ },
  {
    name: 'lib-motion',
    test: /[\\/]node_modules[\\/](motion|motion-dom|motion-utils|framer-motion)[\\/]/,
  },
  { name: 'lib-i18n', test: /[\\/]node_modules[\\/](i18next|react-i18next)[\\/]/ },
  {
    name: 'lib-ui',
    test: /[\\/]node_modules[\\/](@radix-ui|react-remove-scroll|react-remove-scroll-bar|react-style-singleton|use-callback-ref|use-sidecar|aria-hidden|zustand|clsx|tailwind-merge|sonner)[\\/]/,
  },
];

export default defineConfig(() => {
  return {
    define: {
      // Versão do app (package.json, alterada à mão a cada lançamento) gravada no build.
      __APP_VERSION__: JSON.stringify(pkg.version),
      // Porta do console no desenvolvimento local, para o repasse dos links da equipe (padrão do servidor).
      __CONSOLE_DEV_PORT__: JSON.stringify(process.env.CONSOLE_DEV_PORT?.trim() || '3001'),
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'robots.txt',
          'site.webmanifest',
          'favicon.svg',
          'favicon.ico',
          'favicon-32x32.png',
          'favicon-16x16.png',
          'apple-touch-icon.png',
          'apple-splash-1170x2532.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: 'Use Guide - Jericoacoara, Preá & Barrinha',
          short_name: 'Use Guide',
          description:
            'Guia de luxo e turismo para Jericoacoara, Preá e Barrinha de Baixo com condições de vento em tempo real.',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          // Fundo do app (`--ug-app`), para não trocar de cor ao abrir o app instalado (DESIGN.md P16).
          background_color: '#0d0e10',
          theme_color: '#0d0e10',
          lang: 'pt-BR',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          // Push (D25): trata `push` e o toque na notificação (public/push-sw.js).
          importScripts: ['/push-sw.js'],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff2}'],
          // Fotos dos destinos (D37) só baixam quando aparecem; não entram na instalação do app.
          globIgnores: ['**/dest-*.webp'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          navigateFallbackDenylist: [/^\/__/, /^\/api/],
          runtimeCaching: [
            {
              urlPattern: /\/assets\/dest-[\w-]+\.webp$/,
              handler: 'CacheFirst',
              options: {
                cacheName: 'destination-photos',
                expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 30 },
              },
            },
            {
              urlPattern: /^https:\/\/unpkg\.com\/leaflet@.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'leaflet-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern:
                /^https:\/\/(images\.unsplash\.com|firebasestorage\.googleapis\.com)\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'external-images-cache',
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
    ],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            // `entriesAware` separa cada biblioteca pelo conjunto de telas que a usam: o que só uma tela
            // carregada sob demanda usa não vai para a abertura do app (DESIGN.md P11). Pedaços com menos
            // de 20 KB ficam na divisão normal do empacotador, para não virarem dezenas de arquivos mínimos.
            groups: LIBRARY_CHUNKS.map(({ name, test }) => ({
              name,
              test,
              entriesAware: true,
              minSize: 20_000,
            })),
          },
          // O nome do pedaço leva a lista das telas que o usam; no arquivo, basta o nome da biblioteca.
          chunkFileNames: ({ name }: { name: string }) =>
            name.startsWith('lib-')
              ? `assets/${name.split('~')[0]}-[hash].js`
              : 'assets/[name]-[hash].js',
        },
        treeshake: {
          // O código do app não tem efeito colateral ao ser importado (AGENTS.md §2.2.4). Dizer isso ao
          // empacotador deixa os `index.ts` dos domínios só repassarem o que cada tela usa, e as telas
          // carregadas sob demanda saem do arquivo inicial (DESIGN.md P11). Exceções: CSS e o init do i18n.
          moduleSideEffects: (id: string) => {
            if (!id.startsWith(APP_SOURCE_DIR)) return undefined;
            return id.endsWith('.css') || id === I18N_INIT_MODULE;
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
      // Valores fictícios só para os testes carregarem a config do Firebase Web sem rede.
      env: {
        VITE_FIREBASE_API_KEY: 'test-api-key',
        VITE_FIREBASE_AUTH_DOMAIN: 'test.firebaseapp.com',
        VITE_FIREBASE_PROJECT_ID: 'test-project',
        VITE_FIREBASE_STORAGE_BUCKET: 'test-project.appspot.com',
        VITE_FIREBASE_MESSAGING_SENDER_ID: '000000000000',
        VITE_FIREBASE_APP_ID: '1:000000000000:web:test',
        VITE_FIREBASE_FIRESTORE_DATABASE_ID: '(default)',
      },
      // As Functions têm configuração própria (functions/vitest.config.ts), chamada pelo `npm test`.
      include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.{ts,tsx}'],
    },
  };
});
