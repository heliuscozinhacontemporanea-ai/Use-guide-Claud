import type { CaseQueue } from './supportCase';

/** Pessoa da equipe agindo num caso, montada pela aplicação a partir dos papéis (o domínio não os conhece). */
export interface CaseAgent {
  uid: string;
  /** Primeiro nome, o único que quem pediu ajuda vê. */
  name: string;
  /** Filas em que a pessoa trabalha. */
  queues: readonly CaseQueue[];
  /** Filas que a pessoa só lê (Auditor, Privacidade, Qualidade, Planejamento). */
  readQueues: readonly CaseQueue[];
  /** Contas do Use Guide que a pessoa declarou como suas (§7.11). */
  declaredUids: readonly string[];
}
