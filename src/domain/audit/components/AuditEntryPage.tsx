import { useTranslation } from 'react-i18next';
import { formatBusinessDate } from '../../../shared/utils/businessDateTime';
import { KeyValueList } from '../../../ui/components/KeyValueList';
import { NAV_BAR_HEIGHT } from '../../../ui/layouts/stack/StackNavBar';
import type { AuditEntryView } from '../types/auditEntry';
import {
  auditActionName,
  auditActorName,
  auditActorRole,
  auditFullTime,
  auditOriginText,
  auditReasonText,
  auditTargetFull,
  auditTargetId,
} from '../utils/auditText';

/**
 * AU2: quem, o quê, alvo, motivo, nota, quando e de onde (decisão 5), sem PII de terceiros: o IP chega
 * mascarado e o alvo vem com nome, papel e grupo. Só leitura; nenhuma entrada é editada (§7.5).
 */
export function AuditEntryPage({ entry }: { entry: AuditEntryView }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const role = auditActorRole(entry, t, 'full');
  const target = auditTargetFull(entry, t);
  const separator = t('common.listSeparator');
  return (
    <div
      className="w-full max-w-md mx-auto px-4 md:px-6 pb-6"
      style={{ paddingTop: NAV_BAR_HEIGHT + 8 }}
    >
      <KeyValueList
        label={t('auditEntry.title')}
        items={[
          {
            key: 'who',
            label: t('auditEntry.who'),
            value: [auditActorName(entry, t), role].filter(Boolean).join(separator),
          },
          { key: 'what', label: t('auditEntry.what'), value: auditActionName(entry, t) },
          {
            key: 'target',
            label: t('auditEntry.target'),
            value: [auditTargetId(entry, t), target].filter(Boolean).join(separator),
          },
          { key: 'reason', label: t('auditEntry.reason'), value: auditReasonText(entry, t) },
          { key: 'note', label: t('auditEntry.note'), value: entry.note ?? t('common.none') },
          { key: 'when', label: t('auditEntry.when'), value: auditFullTime(entry.at, t, locale) },
          { key: 'from', label: t('auditEntry.from'), value: auditOriginText(entry, t) },
          {
            key: 'requestId',
            label: t('auditEntry.requestId'),
            value: entry.requestId ?? t('common.none'),
          },
          {
            key: 'keptUntil',
            label: t('auditEntry.keptUntil'),
            value: formatBusinessDate(entry.expireAt, locale, { month: 'short', year: 'numeric' }),
          },
          ...(entry.flags.length > 0
            ? [
                {
                  key: 'marks',
                  label: t('auditEntry.marks'),
                  value: entry.flags
                    .map((flag) => t(`auditEntry.flags.${flag}`, { defaultValue: flag }))
                    .join(separator),
                },
              ]
            : []),
        ]}
      />
    </div>
  );
}
