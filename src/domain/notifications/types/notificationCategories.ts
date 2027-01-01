import type { NotificationLink } from './notification';

/**
 * O que a pessoa escolhe (D25, revisão). Compras, ingressos, reservas, conta e, para o parceiro,
 * vendas, cancelamentos, reclamações e repasses chegam sempre: sem eles a pessoa perde um serviço
 * ou um prazo. Avisos opcionais nunca chegam das 23h30 às 5h30 (Brasília).
 */
export interface NotificationPreferences {
  /** Um aviso 5 min antes de a vaga ou o ingresso não pago voltar à venda (D56). */
  purchaseReminders: boolean;
  /** Pedido de avaliação depois de um passeio, evento ou estadia. */
  reviewRequests: boolean;
  /** Novidades e ofertas. Nascem desligadas (LGPD e Apple HIG: marketing só com aceite). */
  news: boolean;
  /** Parceiro: um aviso a cada venda ou um resumo no fim do dia. */
  salesAlerts: 'each' | 'daily';
}

export const DEFAULT_PREFERENCES: NotificationPreferences = {
  purchaseReminders: true,
  reviewRequests: true,
  news: false,
  salesAlerts: 'each',
};

/** Estado das notificações neste aparelho. `install`: iPhone/iPad fora da Tela de Início. */
export type PushDeviceState = 'unsupported' | 'install' | 'default' | 'granted' | 'denied';

/** Linha da central de notificações, já no idioma de quem lê. */
export interface NotificationCenterItem {
  id: string;
  title: string;
  body: string;
  createdAt: Date;
  read: boolean;
  link?: NotificationLink | null;
}
