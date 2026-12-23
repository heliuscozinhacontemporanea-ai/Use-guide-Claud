import { useTranslation } from 'react-i18next';
import { reopenCaseUseCase } from '../../application/usecases/reopenCaseUseCase';
import { useFinishDecision } from '../../hooks/useFinishDecision';
import { type CaseDetail, REOPEN_REASONS, type ReopenReason } from '../../types/casework';
import { CaseDecisionPage } from './CaseDecisionPage';

export function CaseReopenPage({ supportCase }: { supportCase: CaseDetail }) {
  const { t } = useTranslation();
  const finish = useFinishDecision(supportCase.id);
  return (
    <CaseDecisionPage
      title={t('casework.reopen.title')}
      intro={t('casework.reopen.intro')}
      groups={[
        {
          name: 'reason',
          legend: t('common.reason'),
          options: REOPEN_REASONS.map((reason) => ({
            value: reason,
            label: t(`casework.reopenReasons.${reason}`),
          })),
        },
      ]}
      note={null}
      submitLabel={t('casework.reopen.submit')}
      onSubmit={({ choices }) =>
        finish(
          () => reopenCaseUseCase(supportCase.id, choices.reason as ReopenReason),
          t('casework.reopen.done')
        )
      }
    />
  );
}
