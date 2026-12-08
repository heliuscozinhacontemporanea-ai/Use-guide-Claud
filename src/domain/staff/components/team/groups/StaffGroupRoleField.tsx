import type { UseFormRegisterReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { StaffRoleId, StaffRoleView } from '../../../types/staffConsole';
import { StaffSelectField } from '../../fields/StaffSelectField';

const LAYERS = [1, 2, 3, 4] as const;

/** Papel do grupo (EQ5b): escolhido na criação, por camada; depois fica fixo e só aparece. */
export function StaffGroupRoleField({
  id,
  roles,
  fixedRoleId,
  registration,
  error,
}: {
  id: string;
  roles: readonly StaffRoleView[];
  fixedRoleId: StaffRoleId | null;
  registration: UseFormRegisterReturn;
  error?: string;
}) {
  const { t } = useTranslation();
  if (fixedRoleId) {
    return (
      <div className="mt-4">
        <p className="mb-2 text-meta font-semibold text-ink-muted">{t('groupForm.role')}</p>
        <p className="min-h-12 rounded-control border border-line bg-app px-3 py-3 text-body text-ink-muted">
          {t(`roleNames.${fixedRoleId}`)}
        </p>
      </div>
    );
  }
  return (
    <StaffSelectField id={id} label={t('groupForm.role')} registration={registration} error={error}>
      <option value="" disabled>
        {t('groupForm.rolePlaceholder')}
      </option>
      {LAYERS.map((layer) => (
        <optgroup key={layer} label={t(`roles.layers.${layer}`)}>
          {roles
            .filter((role) => role.layer === layer)
            .map((role) => (
              <option key={role.id} value={role.id}>
                {t(`roleNames.${role.id}`)}
              </option>
            ))}
        </optgroup>
      ))}
    </StaffSelectField>
  );
}
