/** `purchase_chosen`: escolheu ingresso ou horário e seguiu (D56); as etapas seguintes o servidor conta. */
export type InteractionType = 'view' | 'whatsapp_click' | 'share' | 'favorite' | 'purchase_chosen';

export interface InteractionHistoryItem {
  /** Dia no fuso do negócio, `AAAA-MM-DD`; a tela formata no idioma ativo. */
  date: string;
  views: number;
}

export interface ItemStats {
  /** Todas as visualizações; a divisão abaixo separa quem estava logado dos visitantes. */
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
