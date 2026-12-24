import type { ReactNode } from 'react';
import type { StatusTone } from '../StatusText';
import type { PurchaseCopy } from './PurchaseOutcomeCard';

/** Em que seção do histórico a compra aparece: o estado do dinheiro, não a data do serviço. */
export type PurchaseSection = 'done' | 'pending' | 'canceled';

/** Compra que venceu sem pagar e ainda pode ser retomada (D56). */
export interface PurchaseResume {
  copy: PurchaseCopy;
  /** "Dom., 3 de jan. · 19:00 · 2 ingressos", já traduzido. */
  when: string;
  /** `tooFew`: há lugar, mas não para todos da escolha. */
  state: 'checking' | 'open' | 'soldOut' | 'tooFew';
  onContinue: () => void;
}

/** Uma linha do histórico de compras, montada pelo domínio que vendeu (ingresso, reserva…). */
export interface PurchaseEntry {
  /** Único entre todos os domínios (ex.: `ticket:<id>`). */
  key: string;
  section: PurchaseSection;
  icon: ReactNode;
  title: string;
  code: string;
  purchasedAt: string;
  /** "Evento em 8 de nov.", já traduzido. */
  serviceLine: string;
  amountMinor: number;
  /** Valor riscado: a compra não foi cobrada ou voltou inteira. */
  struck: boolean;
  status: { tone: StatusTone; text: string };
  /** Falta algo que só a pessoa resolve: a lista abre em Pendentes. */
  needsAction?: boolean;
  /** Ação rápida na própria linha, como "Pagar" numa compra pendente. */
  quickAction?: { label: string; onClick: () => void; disabled?: boolean };
  /** Vira cartão no alto de Pendentes. */
  resume?: PurchaseResume;
}
