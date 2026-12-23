import { KeyRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CardRow, CardRowIcon } from '../../../../../ui/components/CardRow';
import { ListCard } from '../../../../../ui/components/ListRows';
import { ListError, ListLoading } from '../../../../../ui/components/ListState';
import { useStaffRoles } from '../../../hooks/useStaffRoles';
import { ConsoleScreen } from '../../../../../ui/console/ConsoleScreen';
import { ConsoleSection } from '../../../../../ui/console/ConsoleSection';
import { staffConsolePages } from '../staffConsolePages';

const LAYERS = [1, 2, 3, 4] as const;

/** EQ6: papéis por camada. São definidos no código; o console só concede (§7.10). */
export function StaffRolesPage() {
  const { t } = useTranslation();
  const roles = useStaffRoles();
  if (!roles.data) {
    return (
      <ConsoleScreen>
        {roles.error ? (
          <ListError
            message={t(`errors.${roles.error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
            onRetry={roles.retry}
          />
        ) : (
          <ListLoading label={t('common.loading')} />
        )}
      </ConsoleScreen>
    );
  }
  const all = roles.data;
  return (
    <ConsoleScreen wide>
      <div className="lg:grid lg:grid-cols-2 lg:gap-x-8">
        {LAYERS.map((layer) => {
          const inLayer = all.filter((role) => role.layer === layer);
          if (inLayer.length === 0) return null;
          return (
            <ConsoleSection key={layer} title={t(`roles.layers.${layer}`)} className="first:mt-0">
              <ListCard label={t(`roles.layers.${layer}`)}>
                {inLayer.map((role) => (
                  <CardRow
                    key={role.id}
                    leading={<CardRowIcon icon={KeyRound} />}
                    title={t(`roleNames.${role.id}`)}
                    onClick={() => staffConsolePages.push({ view: 'role', roleId: role.id })}
                  />
                ))}
              </ListCard>
            </ConsoleSection>
          );
        })}
      </div>
      <p className="mt-3 px-1 text-caption text-ink-muted">{t('roles.footer')}</p>
    </ConsoleScreen>
  );
}
