import { motionValue } from 'motion/react';

/**
 * Progresso da folha em pilha (0 fechada, 1 aberta). A folha move este valor (também durante o arraste) e
 * o fundo do app o lê para virar cartão no mesmo movimento. Quando uma folha dá lugar a outra, este valor
 * fica em 1 e cada uma entra ou sai no próprio valor (`useStackSheetMotion`).
 */
export const stackSheetProgress = motionValue(0);
