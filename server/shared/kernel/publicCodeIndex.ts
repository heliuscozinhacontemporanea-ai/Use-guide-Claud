/** O que um número identifica. O índice não guarda dado da compra: só onde ela está. */
export type PublicCodeTarget = 'ticket_order' | 'courtesy' | 'booking' | 'plan' | 'case';

export interface PublicCodeEntry {
  code: string;
  target: PublicCodeTarget;
  /** ID do registro; no plano, o do estabelecimento, porque a contratação nova grava por cima. */
  refId: string;
  createdAt: string;
}

export interface PublicCodeIndexPort {
  find(code: string): Promise<PublicCodeEntry | null>;
}
