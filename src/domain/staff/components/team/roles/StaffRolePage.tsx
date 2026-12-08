import { useTranslation } from 'react-i18next';
import { KeyValueList } from '../../../../../ui/components/KeyValueList';
import { ListError, ListLoading } from '../../../../../ui/components/ListState';
import { useStaffRoles } from '../../../hooks/useStaffRoles';
import type { StaffRoleId, StaffRoleView } from '../../../types/staffConsole';
import { joinStaffList } from '../../../utils/staffText';
import { StaffPage } from '../../layout/StaffPage';
import { StaffSection } from '../../layout/StaffSection';

/** EQ7: o que o papel pode, para quem passa adiante, quem concede, quem aprova e por quanto tempo. */
export function StaffRolePage({ roleId }: { roleId: StaffRoleId }) {
  const { t } = useTranslation();
  const roles = useStaffRoles();
  const role = roles.data?.find((item) => item.id === roleId);
  if (!role) {
    return (
      <StaffPage>
        {roles.data || roles.error ? (
          <ListError
            message={t(`errors.${roles.error ?? 'NOT_FOUND'}`, {
              defaultValue: t('errors.INTERNAL_ERROR'),
            })}
            onRetry={roles.retry}
          />
        ) : (
          <ListLoading label={t('common.loading')} />
        )}
      </StaffPage>
    );
  }
  return <RoleDetail role={role} />;
}

function RoleDetail({ role }: { role: StaffRoleView }) {
  const { t, i18n } = useTranslation();
  const forwards = role.forwardsTo.map((id) =>
    id === 'owner' ? t('ownerRoleShort') : t(`roleNames.${id}`)
  );
  return (
    <StaffPage wide>
      <h2 className="font-display text-heading font-bold text-ink break-words">
        {t(`roleNames.${role.id}`)}
      </h2>
      <p className="mt-0.5 text-meta text-ink-muted">{t(`role.layers.${role.layer}`)}</p>
      <div className="lg:grid lg:grid-cols-2 lg:gap-8">
        <div className="mt-4">
          <KeyValueList
            label={t(`roleNames.${role.id}`)}
            items={[
              {
                key: 'forwards',
                label: t('role.forwards'),
                value: forwards.length ? joinStaffList(forwards, i18n.language) : t('common.none'),
              },
              {
                key: 'proposer',
                label: t('role.proposer'),
                value: t(`roleParties.${role.proposer}`),
              },
              {
                key: 'approver',
                label: t('role.approver'),
                value: t(`roleParties.${role.approver ?? 'none'}`),
              },
              {
                key: 'validity',
                label: t('role.validity'),
                value: t('role.days', { count: role.validityDays }),
              },
              {
                key: 'requires',
                label: t('role.requires'),
                value: t(`trainingKinds.${role.training}`),
              },
            ]}
          />
        </div>
        <StaffSection title={t('role.can')} className="lg:mt-4">
          <ul className="rounded-card border border-line bg-surface px-4 py-2">
            {role.permissions.map((permission) => (
              <li
                key={permission}
                className="py-1.5 text-control text-ink break-words before:mr-2 before:text-ink-subtle before:content-['•']"
              >
                {t(`permissions.${permission}`, { defaultValue: permission })}
              </li>
            ))}
          </ul>
        </StaffSection>
      </div>
    </StaffPage>
  );
}
