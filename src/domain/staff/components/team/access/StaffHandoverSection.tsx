import { TriangleAlert, UsersRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../../shared/utils/cn';
import { CardRowIcon } from '../../../../../ui/components/CardRow';
import { ListError } from '../../../../../ui/components/ListState';
import type { StaffHandover } from '../../../hooks/useStaffHandover';
import type { ConsoleMe } from '../../../types/staffConsole';
import { staffOwnerOptions } from '../../../utils/staffOwnerOptions';
import { joinStaffList } from '../../../utils/staffText';
import { SelectField } from '../../../../../ui/console/SelectField';
import { ConsoleNote } from '../../../../../ui/console/ConsoleNote';
import { ConsoleSection } from '../../../../../ui/console/ConsoleSection';

/**
 * Grupos de quem sai ou perde o papel e quem passa a cuidar de cada um (EQ3b, EQ3c, EQ11b; D46). Nada
 * vem escolhido; quem pode cuidar é a lista do servidor. Sem grupos, a página fica como antes.
 */
export function StaffHandoverSection({
  me,
  handover,
  name,
  mode,
}: {
  me: ConsoleMe;
  handover: StaffHandover;
  /** Quem sai ou perde o papel. */
  name: string;
  mode: 'offboard' | 'revoke';
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const { groups, conflict } = handover;

  if (handover.error) {
    return (
      <div className="mt-6">
        <ListError
          message={t(`errors.${handover.error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
          onRetry={handover.retry}
        />
      </div>
    );
  }

  const options = staffOwnerOptions(handover.candidates, me.member.uid, t, locale);

  const conflictText = !conflict
    ? null
    : conflict.kind === 'added'
      ? t(mode === 'offboard' ? 'handover.addedOffboard' : 'handover.addedRevoke', {
          name,
          count: conflict.groups.length,
          groups: joinStaffList(conflict.groups, locale),
        })
      : t(mode === 'offboard' ? 'handover.changedOffboard' : 'handover.changedRevoke', { name });

  return (
    <>
      {conflictText && (
        <div role="alert" className="mt-4">
          <ConsoleNote tone="danger" icon={TriangleAlert}>
            {conflictText}
          </ConsoleNote>
        </div>
      )}
      {groups.length > 0 && (
        <ConsoleSection title={t('handover.title', { name, count: groups.length })}>
          <p className="-mt-0.5 mb-2.5 px-1 text-meta text-ink-muted break-words">
            {mode === 'offboard' ? t('handover.offboardBody') : t('handover.roleBody', { name })}
          </p>
          <ul className="space-y-2">
            {groups.map((group) => {
              const choice = handover.choices[group.id] ?? '';
              const fresh = handover.fresh.includes(group.id);
              return (
                <li
                  key={group.id}
                  className={cn(
                    'rounded-[20px] border bg-surface',
                    fresh && !choice ? 'border-danger/45' : 'border-line'
                  )}
                >
                  <div className="flex min-h-16 items-center gap-3 px-4 py-3.5">
                    <CardRowIcon icon={UsersRound} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-body font-semibold text-ink break-words">
                        {group.name}
                      </span>
                      <span className="block text-meta text-ink-muted break-words">
                        {t('handover.groupLine', {
                          role: t(`roleNames.${group.roleId}`),
                          count: group.people,
                        })}
                      </span>
                    </span>
                    {fresh && (
                      <span className="inline-flex h-[22px] shrink-0 items-center whitespace-nowrap rounded-full border border-line bg-app px-2 text-caption font-semibold text-ink-muted">
                        {t('handover.isNew')}
                      </span>
                    )}
                  </div>
                  <SelectField
                    id={handover.fieldId(group.id)}
                    label={t('handover.label')}
                    aria-label={t('handover.labelFor', { group: group.name })}
                    className="mt-0 px-4 pb-4"
                    value={choice}
                    onChange={(event) => handover.choose(group.id, event.target.value)}
                    error={handover.missing.includes(group.id) ? 'handover.missing' : undefined}
                  >
                    <option value="" disabled>
                      {t('handover.placeholder')}
                    </option>
                    {options.map((option) => (
                      <option key={option.uid} value={option.uid}>
                        {option.label}
                      </option>
                    ))}
                  </SelectField>
                </li>
              );
            })}
          </ul>
        </ConsoleSection>
      )}
    </>
  );
}
