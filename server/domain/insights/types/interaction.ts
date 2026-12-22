export type InteractionType = 'view' | 'whatsapp_click' | 'share' | 'favorite';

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
  'viewsSignedIn' | 'viewsAnonymous' | 'whatsapp_click' | 'share' | 'favorite';
