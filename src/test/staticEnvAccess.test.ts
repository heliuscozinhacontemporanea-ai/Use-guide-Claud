import { describe, expect, it } from 'vitest';

// O Vite troca cada `import.meta.env.NOME` pelo valor. Qualquer outro uso do objeto (nome guardado em
// variável, desestruturação, objeto passado adiante) põe no bundle todas as variáveis VITE_, e o
// console passava a levar a chave do Maps, a do Stripe e o WhatsApp do app (débito B102).
const sources = import.meta.glob(
  ['../**/*.ts', '../**/*.tsx', '!../**/*.test.*', '!../**/*.d.ts'],
  {
    query: '?raw',
    import: 'default',
    eager: true,
  }
) as Record<string, string>;

const NON_STATIC_ACCESS = /import\.meta\.env(?!\.[A-Za-z_$])/g;

describe('variáveis de ambiente no navegador', () => {
  it('são lidas só pelo nome escrito por extenso', () => {
    const offenders = Object.entries(sources).flatMap(([file, text]) =>
      [...text.matchAll(NON_STATIC_ACCESS)].map((match) => {
        const line = text.slice(0, match.index).split('\n').length;
        return `${file}:${line}`;
      })
    );
    expect(Object.keys(sources).length).toBeGreaterThan(100);
    expect(offenders).toEqual([]);
  });
});
