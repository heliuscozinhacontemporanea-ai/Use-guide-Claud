import { useTranslation } from 'react-i18next';
import { StatusText } from '../../../../../ui/components/StatusText';
import { TextButton } from '../../../../../ui/components/TextButton';
import type { StaffReviewItemView } from '../../../types/staffConsole';
import type { StaffReviewActions } from './useStaffReviewActions';

/** "Tirar" e "Manter" lado a lado, com alvo de 44 px; depois de mantida, só o status (EQ11, PC). */
export function StaffReviewButtons({
  item,
  actions,
}: {
  item: StaffReviewItemView;
  actions: StaffReviewActions;
}) {
  const { t } = useTranslation();
  if (item.kept) return <StatusText tone="success">{t('review.kept')}</StatusText>;
  const name = actions.nameOf(item);
  const role = t(`roleNames.${item.roleId}`);
  const busy = actions.busy !== null;
  return (
    <span className="flex items-center gap-4">
      <TextButton
        className="text-ink-muted"
        disabled={busy}
        aria-label={t('review.removeLabel', { role, name })}
        onClick={() => actions.remove(item)}
      >
        {t('review.remove')}
      </TextButton>
      <TextButton
        tone="accent"
        disabled={busy}
        aria-busy={actions.busy === item.grantId}
        aria-label={t('review.keepLabel', { role, name })}
        onClick={() => void actions.keep(item)}
      >
        {t('review.keep')}
      </TextButton>
    </span>
  );
}
