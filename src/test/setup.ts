import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeAll, vi } from 'vitest';
import { i18nReady } from '../shared/i18n/config';

// Como no app (main.tsx), os testes só começam com o idioma inicial carregado. O jsdom se apresenta
// como en-US e o inglês chega sob demanda: sem esperar, ele chegaria no meio de um teste (trocando
// textos e o `t`) ou depois do fim (atualização numa tela já desmontada).
beforeAll(() => i18nReady);

// O jsdom 31.3 passou a ter `matchMedia`, com uma janela de 1024 × 768: as telas se montariam como no
// computador. Os testes partem do celular, como o app (DESIGN.md §12); quem testa o computador troca isto.
vi.stubGlobal('matchMedia', (query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
  addListener: () => undefined,
  removeListener: () => undefined,
  dispatchEvent: () => false,
}));

afterEach(() => {
  cleanup();
});
