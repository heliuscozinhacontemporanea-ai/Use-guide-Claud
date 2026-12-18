import { readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig, type Plugin } from 'vite';
import pkg from './package.json';
import { CONSOLE_VERSION_FILE } from './src/console/version/consoleVersionFile';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const APP_SOURCE_DIR = `${path.resolve(__dirname, 'src')}${path.sep}`;
const I18N_INIT_MODULE = path.resolve(__dirname, 'src/shared/i18n/consoleI18n.ts');

/** O console não leva a pasta `public/` do app (manifesto, service worker, robots): só o ícone. */
function consoleFavicon(): Plugin {
  return {
    name: 'console-favicon',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'favicon.svg',
        source: readFileSync(path.resolve(__dirname, 'public/favicon.svg')),
      });
    },
  };
}

/**
 * O arquivo de entrada publicado, que o console aberto compara com o que carregou para avisar da versão
 * nova (D47). O nome dele muda quando muda qualquer código que ele carrega, porque leva os nomes dos
 * arquivos sob demanda.
 */
function consoleVersionFile(): Plugin {
  let base = '/';
  return {
    name: 'console-version',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    generateBundle(_options, bundle) {
      const entries = Object.values(bundle).filter((item) => item.type === 'chunk' && item.isEntry);
      const [entry] = entries;
      if (!entry || entries.length > 1) {
        this.error(`o console precisa de um arquivo de entrada, e tem ${entries.length}`);
      }
      this.emitFile({
        type: 'asset',
        fileName: CONSOLE_VERSION_FILE,
        source: `${JSON.stringify({ entry: `${base}${entry.fileName}` })}\n`,
      });
    },
  };
}

/**
 * Build do console da equipe (D44): bundle e pasta próprios (`dist-console/`), separados do app, para
 * nunca sair no site do app nem no service worker dele. O site do Hosting que o serve é da fase 0c.
 */
export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [react(), tailwindcss(), consoleFavicon(), consoleVersionFile()],
  publicDir: false,
  build: {
    outDir: 'dist-console',
    emptyOutDir: true,
    rolldownOptions: {
      input: path.resolve(__dirname, 'console.html'),
      treeshake: {
        // Mesma regra do app (vite.config.ts): só CSS e o init do i18n têm efeito ao importar.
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
});
