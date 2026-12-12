import { useTranslation } from 'react-i18next';
import { usePagedData } from '../../../../../shared/hooks/usePagedData';
import { CardRow } from '../../../../../ui/components/CardRow';
import { LetterAvatar } from '../../../../../ui/components/LetterAvatar';
import { ListCard } from '../../../../../ui/components/ListRows';
import { ListEmpty, ListError, ListLoading } from '../../../../../ui/components/ListState';
import { TextButton } from '../../../../../ui/components/TextButton';
import { listStaffMembersUseCase } from '../../../application/usecases/listStaffMembersUseCase';
import { formatStaffDate } from '../../../utils/staffDates';

/** Desligadas (EQ2): nome e e-mail saíram da ficha; fica a data, e o histórico na Auditoria. */
export function StaffOffboardedList({ onOpen }: { onOpen: (uid: string) => void }) {
  const { t, i18n } = useTranslation();
  const list = usePagedData('offboarded', (cursor) =>
    listStaffMembersUseCase({ status: 'offboarded', cursor })
  );
  if (list.loading) return <ListLoading label={t('common.loading')} />;
  if (list.error && !list.items) {
    return (
      <ListError
        message={t(`errors.${list.error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
        onRetry={list.reload}
      />
    );
  }
  const items = list.items ?? [];
  if (items.length === 0) return <ListEmpty message={t('people.empty')} />;
  return (
    <>
      <ListCard label={t('people.offboarded')}>
        {items.map((member) => (
          <CardRow
            key={member.uid}
            leading={<LetterAvatar name={null} />}
            title={t('common.unknownPerson')}
            sub={t('statuses.offboarded')}
            aside={
              member.offboardedAt && (
                <span className="shrink-0 text-meta text-ink-muted">
                  {formatStaffDate(member.offboardedAt, i18n.language)}
                </span>
              )
            }
            onClick={() => onOpen(member.uid)}
          />
        ))}
      </ListCard>
      {list.moreError && (
        <p role="alert" className="mt-2 text-center text-meta text-danger">
          {t(`errors.${list.moreError}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
        </p>
      )}
      {list.hasMore && (
        <div className="mt-2 flex justify-center">
          <TextButton tone="accent" onClick={list.loadMore} disabled={list.loadingMore}>
            {t('common.more')}
          </TextButton>
        </div>
      )}
    </>
  );
}
