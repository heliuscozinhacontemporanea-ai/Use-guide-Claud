import { getPartnerRepliedAtUseCase } from '../../../domain/casework';
import { listOverdueDisputeRepliesUseCase, type PaymentDispute } from '../../../domain/payment';
import { settleDisputeApplicationUseCase } from './settleDisputeApplicationUseCase';

/**
 * Rotina diária: contestação perdida sem prova de uso em que o parceiro não contou nada até o prazo. O
 * valor sai do repasse dele. Se ele escreveu, a decisão continua com a equipe.
 */
export async function settleOverdueDisputesApplicationUseCase(): Promise<{
  settled: number;
  failed: number;
}> {
  const summary = { settled: 0, failed: 0 };
  for (const dispute of await listOverdueDisputeRepliesUseCase()) {
    try {
      if (await partnerReplied(dispute)) continue;
      await settleDisputeApplicationUseCase(dispute, 'lost_partner_pays');
      summary.settled += 1;
    } catch (error) {
      // Uma falha não segura as outras; a rodada seguinte tenta de novo.
      summary.failed += 1;
      console.error(
        { domain: 'payment', operation: 'dispute.settleOverdue' },
        'Contestação não encerrada',
        error instanceof Error ? error.name : 'unknown'
      );
    }
  }
  return summary;
}

async function partnerReplied({ caseId }: PaymentDispute): Promise<boolean> {
  return caseId !== null && (await getPartnerRepliedAtUseCase(caseId)) !== null;
}
