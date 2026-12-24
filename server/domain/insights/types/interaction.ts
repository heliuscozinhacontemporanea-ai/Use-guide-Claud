/** `purchase_chosen`: escolheu data e quantidade e seguiu para comprar (D56). */
export type InteractionType = 'view' | 'whatsapp_click' | 'share' | 'favorite' | 'purchase_chosen';

/** Etapas da compra contadas pelo servidor, uma vez por compra (D56). */
export type PurchaseStep = 'purchase_reserved' | 'purchase_payment_opened' | 'purchase_paid';

export interface PurchaseStepInput {
  itemId: string;
  itemCollection: 'items' | 'events';
  purchaseId: string;
  step: PurchaseStep;
}

export interface InteractionHistoryItem {
  /** Dia no fuso do negócio, `AAAA-MM-DD`; a tela formata no idioma ativo. */
  date: string;
  views: number;
}

export interface ItemStats {
  /** Todas as visualizações: com e sem login (decisão de 2026-10-19). */
  views: number;
  viewsSignedIn: number;
  viewsAnonymous: number;
  whatsapp_click: number;
  share: number;
  favorite: number;
  history: InteractionHistoryItem[];
  /** Visitas do mês atual e do anterior, no fuso do negócio (p19). */
  month: { currentViews: number; previousViews: number };
}

/** Contadores gravados por item e por dia; nenhum identifica quem visitou. */
export type InteractionCounter =
  'viewsSignedIn' | 'viewsAnonymous' | Exclude<InteractionType, 'view'> | PurchaseStep;
