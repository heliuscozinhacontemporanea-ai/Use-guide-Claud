import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Configuração própria das Functions, com a raiz nesta pasta (B103). Rodando com a raiz do app, o
// `vi.mock('firebase-functions/…')` pegava o pacote da raiz, e o código usava o de
// `functions/node_modules` quando ele estava instalado, então o teste rodava o SDK de verdade.
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
