import { useTranslation } from 'react-i18next';
import { askTicketReturnUseCase } from '../../application/usecases/askTicketReturnUseCase';
import { useFinishDecision } from '../../hooks/useFinishDecision';
import {
  type CaseDetail,
  RETURN_HOURS,
  RETURN_REASONS,
  type ReturnHours,
  type ReturnReason,
} from '../../types/casework';
import { deskPersonName } from '../../utils/caseText';
import { CaseDecisionPage } from './CaseDecisionPage';

const USUAL_HOURS = '24';

/** Pede a quem recebeu que devolva ou responda, com prazo (D54, decisão 4). */
export function CaseAskReturnPage({ supportCase }: { supportCase: CaseDetail }) {
  const { t } = useTranslation();
  const finish = useFinishDecision(supportCase.id);
  const tickets = (supportCase.purchase?.transferred ?? []).map(({ position, owner }) => ({
    value: String(position),
    label: [t('casework.askReturn.ticketOption', { position }), deskPersonName(owner, t)].join(
      t('common.listSeparator')
    ),
  }));
  return (
    <CaseDecisionPage
      title={t('casework.askReturn.title')}
      intro={t('casework.askReturn.intro')}
      groups={[
        {
          name: 'position',
          legend: t('casework.askReturn.ticket'),
          options: tickets,
          initial: tickets.length === 1 ? tickets[0]?.value : undefined,
        },
        {
          name: 'hours',
          legend: t('casework.askReturn.hours'),
          options: RETURN_HOURS.map((hours) => ({
            value: String(hours),
            label: t('casework.askReturn.hoursOption', { count: hours }),
          })),
          initial: USUAL_HOURS,
          hint: t('casework.askReturn.hoursHint'),
        },
        {
          name: 'reason',
          legend: t('common.reason'),
          options: RETURN_REASONS.map((reason) => ({
            value: reason,
            label: t(`casework.returnReasons.${reason}`),
          })),
        },
      ]}
      note={null}
      submitLabel={t('casework.askReturn.submit')}
      onSubmit={({ choices }) =>
        finish(
          () =>
            askTicketReturnUseCase(supportCase.id, {
              position: Number(choices.position),
              hours: Number(choices.hours) as ReturnHours,
              reason: choices.reason as ReturnReason,
            }),
          t('casework.askReturn.done')
        )
      }
    />
  );
}
