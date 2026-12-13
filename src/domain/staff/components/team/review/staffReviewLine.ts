import type { Translate } from '../../../../../shared/i18n/translate';
import type { StaffReviewItemView } from '../../../types/staffConsole';
import { formatStaffShortDate } from '../../../utils/staffDates';

/**
 * "desde 8 de dez. · treinamento em dia": desde quando, o fim do acesso temporário e, enquanto falta
 * revisar, se o treinamento do papel está em dia (EQ11).
 */
export function staffReviewLine(item: StaffReviewItemView, t: Translate, locale: string): string {
  const parts = [t('review.since', { date: formatStaffShortDate(item.since, locale) })];
  if (item.endsAt) {
    parts.push(t('review.temporary', { date: formatStaffShortDate(item.endsAt, locale) }));
  }
  if (!item.kept) {
    parts.push(t(item.trainingCurrent ? 'review.trainingDone' : 'review.trainingMissing'));
  }
  return parts.join(t('common.listSeparator'));
}
