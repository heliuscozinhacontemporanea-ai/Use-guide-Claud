import { useState } from 'react';
import { newVisitSeed } from '../utils/visitRandom';

/**
 * Semente do sorteio das vagas pagas (D11): fixa enquanto a tela está aberta, para os cartões não
 * trocarem de lugar quando o catálogo atualiza; nova na próxima visita.
 */
export function useVisitSeed(): number {
  const [seed] = useState(newVisitSeed);
  return seed;
}
