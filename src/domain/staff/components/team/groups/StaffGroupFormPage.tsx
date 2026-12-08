import { zodResolver } from '@hookform/resolvers/zod';
import { UsersRound } from 'lucide-react';
import { useId, useState } from 'react';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { SUPPORTED_LOCALES } from '../../../../../shared/i18n/locale';
import { cn } from '../../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../../shared/utils/stableErrorCode';
import { ListError, ListLoading } from '../../../../../ui/components/ListState';
import { BUTTON_PRIMARY } from '../../../../../ui/styles/controls';
import { createStaffGroupUseCase } from '../../../application/usecases/createStaffGroupUseCase';
import { updateStaffGroupUseCase } from '../../../application/usecases/updateStaffGroupUseCase';
import { useStaffRoles } from '../../../hooks/useStaffRoles';
import {
  refreshStaffTeam,
  useStaffDirectory,
  useStaffGroups,
} from '../../../hooks/useStaffTeamData';
import { type StaffGroupForm, staffGroupFormSchema } from '../../../schemas/staffTeamSchemas';
import {
  type ConsoleMe,
  STAFF_DESTINATIONS,
  STAFF_GROUP_VALIDITY_DAYS,
  type StaffGroupView,
  type StaffMemberView,
  type StaffRoleId,
  type StaffRoleView,
} from '../../../types/staffConsole';
import { staffMemberName } from '../../../utils/staffText';
import { StaffChoiceChips } from '../../fields/StaffChoiceChips';
import { StaffField } from '../../fields/StaffField';
import { StaffFormError } from '../../fields/StaffFormError';
import { StaffSelectField } from '../../fields/StaffSelectField';
import { StaffPage } from '../../layout/StaffPage';
import { staffConsolePages } from '../staffConsolePages';
import { StaffGroupRoleField } from './StaffGroupRoleField';

const ALL_DESTINATIONS = 'all';

/** Quem pode cuidar de um grupo: o Responsável ou quem tem papel com `group.manage` (líderes, acesso). */
function canOwnGroups(member: StaffMemberView, roles: readonly StaffRoleView[]): boolean {
  if (member.status !== 'active') return false;
  if (member.isOwner) return true;
  return member.grants.some((grant) =>
    roles.find((role) => role.id === grant.roleId)?.permissions.includes('group.manage')
  );
}

/** EQ5b: grupo novo ou editado. O papel não muda depois de criado; as filas entram na fase 1. */
export function StaffGroupFormPage({ me, groupId }: { me: ConsoleMe; groupId?: string }) {
  const { t } = useTranslation();
  const roles = useStaffRoles();
  const directory = useStaffDirectory(me);
  const groups = useStaffGroups(me);
  const group = groupId ? groups.data?.find((item) => item.id === groupId) : undefined;
  const failure = roles.error ?? directory.error ?? (groupId && !group ? groups.error : null);

  if (roles.data && directory.data && (!groupId || group)) {
    return <GroupForm me={me} roles={roles.data} members={directory.data} group={group ?? null} />;
  }
  return (
    <StaffPage>
      {failure ? (
        <ListError
          message={t(`errors.${failure}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
          onRetry={() => {
            roles.retry();
            directory.retry();
            groups.retry();
          }}
        />
      ) : (
        <ListLoading label={t('common.loading')} />
      )}
    </StaffPage>
  );
}

function GroupForm({
  me,
  roles,
  members,
  group,
}: {
  me: ConsoleMe;
  roles: StaffRoleView[];
  members: StaffMemberView[];
  group: StaffGroupView | null;
}) {
  const { t } = useTranslation();
  const formId = useId();
  const [error, setError] = useState<string | null>(null);
  const owners = members.filter((member) => canOwnGroups(member, roles));
  const form = useForm<StaffGroupForm>({
    resolver: zodResolver(staffGroupFormSchema),
    defaultValues: group
      ? {
          name: group.name,
          roleId: group.roleId,
          locales: group.scope.locales,
          destinations: group.scope.destinations.filter(
            (slug): slug is (typeof STAFF_DESTINATIONS)[number] =>
              (STAFF_DESTINATIONS as readonly string[]).includes(slug)
          ),
          ownerUid: group.ownerUid,
          validityDays: group.validityDays,
        }
      : {
          name: '',
          roleId: '',
          locales: [...SUPPORTED_LOCALES],
          destinations: [],
          ownerUid: owners.some((member) => member.uid === me.member.uid) ? me.member.uid : '',
          validityDays: 180,
        },
  });
  const locales = useController({ control: form.control, name: 'locales' });
  const destinations = useController({ control: form.control, name: 'destinations' });
  const validity = useController({ control: form.control, name: 'validityDays' });
  const roleId = form.watch('roleId');
  const role = roles.find((item) => item.id === roleId);
  // A concessão vence no menor prazo entre o do grupo e o do papel: o formulário só oferece os que cabem.
  const validities = [
    ...new Set<number>([
      ...STAFF_GROUP_VALIDITY_DAYS.filter((days) => !role || days <= role.validityDays),
      ...(group ? [group.validityDays] : []),
    ]),
  ].sort((a, b) => a - b);
  const { errors } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    setError(null);
    const scope = {
      queues: group?.scope.queues ?? [],
      locales: values.locales,
      destinations: values.destinations,
    };
    try {
      if (group) {
        await updateStaffGroupUseCase(group.id, {
          name: values.name,
          scope,
          ownerUid: values.ownerUid,
          validityDays: values.validityDays,
        });
        toast.success(t('groupForm.saved'));
        await refreshStaffTeam(me, ['groups']);
        staffConsolePages.back();
        return;
      }
      const created = await createStaffGroupUseCase({
        name: values.name,
        roleId: values.roleId as StaffRoleId,
        scope,
        ownerUid: values.ownerUid,
        validityDays: values.validityDays,
      });
      toast.success(t('groupForm.created'));
      await refreshStaffTeam(me, ['groups']);
      staffConsolePages.replace({ view: 'group', groupId: created.id });
    } catch (failure) {
      setError(stableErrorCode(failure));
    }
  });

  const toggleLocale = (locale: (typeof SUPPORTED_LOCALES)[number]) => {
    const current = locales.field.value;
    locales.field.onChange(
      current.includes(locale)
        ? current.filter((item) => item !== locale)
        : SUPPORTED_LOCALES.filter((item) => item === locale || current.includes(item))
    );
  };
  const toggleDestination = (value: string) => {
    if (value === ALL_DESTINATIONS) {
      destinations.field.onChange([]);
      return;
    }
    const current = destinations.field.value;
    const slug = value as (typeof STAFF_DESTINATIONS)[number];
    destinations.field.onChange(
      current.includes(slug)
        ? current.filter((item) => item !== slug)
        : STAFF_DESTINATIONS.filter((item) => item === slug || current.includes(item))
    );
  };

  return (
    <StaffPage
      footer={
        <button
          type="submit"
          form={formId}
          disabled={form.formState.isSubmitting}
          className={cn(BUTTON_PRIMARY, 'w-full min-h-[52px] text-base')}
        >
          {t(group ? 'groupForm.submitEdit' : 'groupForm.submitCreate')}
        </button>
      }
    >
      <form id={formId} noValidate onSubmit={submit}>
        <StaffField
          id={`${formId}-name`}
          label={t('groupForm.name')}
          icon={UsersRound}
          registration={form.register('name')}
          error={errors.name?.message}
          autoComplete="off"
        />
        <StaffGroupRoleField
          id={`${formId}-role`}
          roles={roles}
          fixedRoleId={group?.roleId ?? null}
          registration={form.register('roleId', {
            onChange: (event: { target: { value: string } }) => {
              const max = roles.find((item) => item.id === event.target.value)?.validityDays;
              if (max && form.getValues('validityDays') > max) {
                const fits = STAFF_GROUP_VALIDITY_DAYS.filter((days) => days <= max);
                form.setValue('validityDays', fits[fits.length - 1] ?? max);
              }
            },
          })}
          error={errors.roleId?.message}
        />
        <StaffChoiceChips
          legend={t('groupForm.locales')}
          multiple
          options={SUPPORTED_LOCALES.map((value) => ({ value, label: value }))}
          selected={locales.field.value}
          onToggle={toggleLocale}
          error={errors.locales?.message}
        />
        <StaffChoiceChips
          legend={t('groupForm.destinations')}
          multiple
          options={[
            { value: ALL_DESTINATIONS, label: t('groupForm.allDestinations') },
            ...STAFF_DESTINATIONS.map((value) => ({ value, label: t(`destinations.${value}`) })),
          ]}
          selected={
            destinations.field.value.length === 0 ? [ALL_DESTINATIONS] : destinations.field.value
          }
          onToggle={toggleDestination}
        />
        <StaffSelectField
          id={`${formId}-owner`}
          label={t('groupForm.owner')}
          hint={t('groupForm.ownerHint')}
          registration={form.register('ownerUid')}
          error={errors.ownerUid?.message}
        >
          <option value="" disabled>
            {t('groupForm.ownerPlaceholder')}
          </option>
          {owners.map((member) => (
            <option key={member.uid} value={member.uid}>
              {staffMemberName(member, t)}
            </option>
          ))}
        </StaffSelectField>
        <StaffChoiceChips
          legend={t('groupForm.validity')}
          options={validities.map((days) => ({
            value: String(days),
            label: t('role.days', { count: days }),
          }))}
          selected={[String(validity.field.value)]}
          onToggle={(value) => validity.field.onChange(Number(value))}
          hint={t('groupForm.validityHint')}
          error={errors.validityDays?.message}
        />
        <StaffFormError code={error} />
      </form>
    </StaffPage>
  );
}
