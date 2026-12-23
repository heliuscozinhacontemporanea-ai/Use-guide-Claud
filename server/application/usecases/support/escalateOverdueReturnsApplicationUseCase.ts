import { escalateOverdueReturnsUseCase } from '../../../domain/casework';

/**
 * Pedido de devolução sem devolução nem resposta no prazo sobe para quem pode devolver pela equipe (D54).
 * Roda junto do job que expira pedidos, a cada 5 minutos; se falhar, a próxima rodada tenta de novo.
 */
export async function escalateOverdueReturnsApplicationUseCase(): Promise<number> {
  try {
    return await escalateOverdueReturnsUseCase();
  } catch (error) {
    console.error(
      { domain: 'casework', operation: 'escalateOverdueReturns' },
      'Falha ao subir devoluções vencidas',
      error instanceof Error ? error.name : 'unknown'
    );
    return 0;
  }
}
