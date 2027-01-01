import {
  openPaymentCheckCaseUseCase,
  settleOtherPaymentCheckCasesUseCase,
  type CaseCause,
  type CaseSubject,
} from '../../../domain/casework';
import { createNotificationUseCase } from '../../../domain/notifications';
import {
  checkPayoutAccountUseCase,
  isAccountRefusal,
  type StuckPayout,
} from '../../../domain/payment';
import { getUserProfileUseCase } from '../../../domain/users';
import { DEFAULT_LOCALE } from '../../../shared/kernel/locale';

const NO_SERVICE = { code: '', startsAt: null, timeZone: null, city: null } as const;

/** Um caso por conta de parceiro; do lado da plataforma, um por motivo, com todas as vendas. */
function caseIdOf(payout: StuckPayout): string {
  if (isAccountRefusal(payout)) return payout.accountKey;
  return payout.refusal.reason === 'balance' ? 'payout_refused_balance' : 'payout_refused_other';
}

function causeOf(code: CaseCause['code'], payouts: StuckPayout[]): CaseCause {
  const [first] = [...payouts].sort((a, b) => a.refusal.since.localeCompare(b.refusal.since));
  return {
    code,
    facts: {
      amountMinor: payouts.reduce((sum, payout) => sum + payout.amountMinor, 0),
      sales: payouts.length,
      ...(first ? { since: first.refusal.since, sale: first.code } : {}),
      // Só onde aparece: um código novo para a mesma conta viraria outra linha igual no histórico.
      ...(first && code === 'payout_refused_other' ? { reason: first.refusal.code } : {}),
    },
  };
}

/**
 * A conta do parceiro não recebe. Se falta algo no cadastro, ele é avisado uma vez por caso e pode escrever
 * nele; se o Stripe está analisando a conta ou a desativou, não há o que ele corrigir, e só a equipe vê.
 */
async function openAccountCase(accountKey: string, payouts: StuckPayout[]): Promise<void> {
  const account = await checkPayoutAccountUseCase(accountKey);
  if (!account) return;
  const { ownerUid, legalName, partnerFixes } = account;
  const profile = await getUserProfileUseCase(ownerUid);
  const cause = causeOf(
    partnerFixes ? 'payout_refused_account' : 'payout_refused_blocked',
    payouts
  );
  const subject: CaseSubject = {
    ...NO_SERVICE,
    type: 'payment_account',
    id: accountKey,
    title: legalName ?? '',
  };
  const { supportCase } = await openPaymentCheckCaseUseCase({
    topic: 'payout_refused',
    subject,
    linkId: accountKey,
    ...(partnerFixes ? { requesterUid: ownerUid } : {}),
    cause,
    relatedUids: [ownerUid],
    locale: profile?.preferredLocale ?? DEFAULT_LOCALE,
  });
  if (!partnerFixes) return;
  await createNotificationUseCase({
    recipientUid: ownerUid,
    type: 'payout_refused',
    params: { amountMinor: cause.facts.amountMinor ?? 0 },
    link: { screen: 'partner_account', id: accountKey },
    dedupeKey: `payout_refused_${supportCase.id}`,
  });
}

/** Falta saldo ou o Stripe não aceitou o pedido: a correção é nossa, e só a equipe fica sabendo. */
async function openPlatformCase(id: string, payouts: StuckPayout[]): Promise<void> {
  const code = id === 'payout_refused_balance' ? id : 'payout_refused_other';
  await openPaymentCheckCaseUseCase({
    topic: 'payout_refused',
    subject: { ...NO_SERVICE, type: 'system', id, title: 'Stripe' },
    linkId: id,
    cause: causeOf(code, payouts),
    relatedUids: [],
    locale: DEFAULT_LOCALE,
  });
}

/**
 * Abre ou atualiza o caso de cada motivo e encerra os que já não têm repasse parado (D57). `complete`: a
 * rodada viu todos os repasses; sem isso, um que ficou de fora teria o caso encerrado ainda parado.
 */
export async function followStuckPayouts(stuck: StuckPayout[], complete: boolean): Promise<void> {
  const groups = new Map<string, StuckPayout[]>();
  for (const payout of stuck) {
    const id = caseIdOf(payout);
    groups.set(id, [...(groups.get(id) ?? []), payout]);
  }
  for (const [id, payouts] of groups) {
    const [first] = payouts;
    const account = first && isAccountRefusal(first);
    // Um caso que não abre não pode segurar os outros; a próxima rodada tenta de novo.
    await (account ? openAccountCase(id, payouts) : openPlatformCase(id, payouts)).catch(
      (error: unknown) => {
        console.error({ domain: 'payment', operation: 'payout.stuck' }, 'Caso não gravado', {
          name: error instanceof Error ? error.name : 'unknown',
        });
      }
    );
  }
  if (!complete) return;
  await settleOtherPaymentCheckCasesUseCase(
    'payout_refused',
    [...groups.keys()],
    'payout_unblocked'
  );
}
