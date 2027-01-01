import type { PostProcessorModule } from 'i18next';

/**
 * As datas abreviadas terminam em ponto ("9 de jan."), e o texto que as recebe também: sem isto, a frase
 * acabaria em "jan..". Reticências ficam como estão.
 */
export function withSinglePeriod(text: string): string {
  return text.replace(/(^|[^.])\.\.(?!\.)/g, '$1.');
}

export const singlePeriod: PostProcessorModule = {
  type: 'postProcessor',
  name: 'singlePeriod',
  process: withSinglePeriod,
};
