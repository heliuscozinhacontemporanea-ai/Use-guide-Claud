import type { Translate } from '../../../../../shared/i18n/translate';
import type { StaffReviewItemView } from '../../../types/staffConsole';
import { formatStaffShortDate } from '../../../utils/staffDates';

/**
 * "desde 8 de dez. · treinamento em dia · cuida de 2 grupos": desde quando, o fim do acesso temporário e,
 * enquanto falta revisar, se o treinamento do papel está em dia e de quantos grupos a pessoa cuida com
 * ele (tirar pede o novo dono; EQ11, D46).
 */
export function staffReviewLine(item: StaffReviewItemView, t: Translate, locale: string): string {
  const parts = [t('review.since', { date: formatStaffShortDate(item.since, locale) })];
  if (item.endsAt) {
    parts.push(t('review.temporary', { date: formatStaffShortDate(item.endsAt, locale) }));
  }
  if (!item.kept) {
    parts.push(t(item.trainingCurrent ? 'review.trainingDone' : 'review.trainingMissing'));
    if (item.ownedGroups > 0) parts.push(t('review.ownedGroups', { count: item.ownedGroups }));
  }
  return parts.join(t('common.listSeparator'));
}
