import type { Locale } from '../../../shared/kernel/locale';

export interface MachineTranslationPort {
  /** Falha com erro do adapter; quem chama decide quando tentar de novo. */
  translate(input: { text: string; from: Locale; to: Locale }): Promise<string>;
}
