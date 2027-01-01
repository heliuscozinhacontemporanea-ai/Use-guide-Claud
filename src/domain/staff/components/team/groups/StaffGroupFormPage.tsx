import { zodResolver } from '@hookform/resolvers/zod';
import { UsersRound } from 'lucide-react';
import { useId, useState } from 'react';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useAsyncData } from '../../../../../shared/hooks/useAsyncData';
import { SUPPORTED_LOCALES } from '../../../../../shared/i18n/locale';
import { cn } from '../../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../../shared/utils/stableErrorCode';
import { KeyValueList } from '../../../../../ui/components/KeyValueList';
import { ListError, ListLoading } from '../../../../../ui/components/ListState';
import { BUTTON_PRIMARY } from '../../../../../ui/styles/controls';
import { createStaffGroupUseCase } from '../../../application/usecases/createStaffGroupUseCase';
import { getStaffGroupOwnersUseCase } from '../../../application/usecases/getStaffGroupOwnersUseCase';
import { updateStaffGroupUseCase } from '../../../application/usecases/updateStaffGroupUseCase';
import { useStaffNames } from '../../../hooks/useStaffNames';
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
  type StaffGroupView,
  type StaffRoleId,
  type StaffRoleView,
} from '../../../types/staffConsole';
import { staffManagesAllGroups } from '../../../utils/staffCan';
import { type StaffOwnerOption, staffOwnerOptions } from '../../../utils/staffOwnerOptions';
import { ChoiceChips } from '../../../../../ui/console/ChoiceChips';
import { ConsoleField } from '../../../../../ui/console/ConsoleField';
import { ConsoleFormError } from '../../../../../ui/console/ConsoleFormError';
import { SelectField } from '../../../../../ui/console/SelectField';
import { ConsoleScreen } from '../../../../../ui/console/ConsoleScreen';
import { staffConsolePages } from '../staffConsolePages';
import { StaffGroupRoleField } from './StaffGroupRoleField';

const ALL_DESTINATIONS = 'all';

/**
 * EQ5b: grupo novo ou editado. O papel não muda depois de criado; as filas entram na fase 1. Quem pode
 * cuidar vem do servidor, com as mesmas regras da troca de dono (D46); quem não troca o dono (o líder no
 * próprio grupo) só vê quem cuida. Grupo sem quem cuida abre com o dono vazio ("Escolher quem cuida").
 */
export function StaffGroupFormPage({ me, groupId }: { me: ConsoleMe; groupId?: string }) {
  const { t, i18n } = useTranslation();
  const roles = useStaffRoles();
  const directory = useStaffDirectory(me);
  const groups = useStaffGroups(me);
  const managesAll = staffManagesAllGroups(me);
  const owners = useAsyncData(managesAll ? 'group-owners' : null, () =>
    getStaffGroupOwnersUseCase({})
  );
  const group = groupId ? groups.data?.find((item) => item.id === groupId) : undefined;
  const failure =
    roles.error ?? directory.error ?? owners.error ?? (groupId && !group ? groups.error : null);

  if (roles.data && directory.data && (!managesAll || owners.data) && (!groupId || group)) {
    const options = owners.data
      ? staffOwnerOptions(owners.data.candidates, me.member.uid, t, i18n.language)
      : null;
    return <GroupForm me={me} roles={roles.data} options={options} group={group ?? null} />;
  }
  return (
    <ConsoleScreen>
      {failure ? (
        <ListError
          message={t(`errors.${failure}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
          onRetry={() => {
            roles.retry();
            directory.retry();
            groups.retry();
            owners.reload();
          }}
        />
      ) : (
        <ListLoading label={t('common.loading')} />
      )}
    </ConsoleScreen>
  );
}

function GroupForm({
  me,
  roles,
  options,
  group,
}: {
  me: ConsoleMe;
  roles: StaffRoleView[];
  /** Quem pode passar a cuidar; `null` quando a pessoa não troca o dono. */
  options: StaffOwnerOption[] | null;
  group: StaffGroupView | null;
}) {
  const { t } = useTranslation();
  const formId = useId();
  const nameOf = useStaffNames(me);
  const [error, setError] = useState<string | null>(null);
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
          ownerUid: group.ownerGap ? '' : group.ownerUid,
        }
      : {
          name: '',
          roleId: '',
          locales: [...SUPPORTED_LOCALES],
          destinations: [],
          ownerUid: options?.some((option) => option.uid === me.member.uid) ? me.member.uid : '',
        },
  });
  const locales = useController({ control: form.control, name: 'locales' });
  const destinations = useController({ control: form.control, name: 'destinations' });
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
    <ConsoleScreen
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
        <ConsoleField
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
          registration={form.register('roleId')}
          error={errors.roleId?.message}
        />
        <ChoiceChips
          legend={t('groupForm.locales')}
          multiple
          options={SUPPORTED_LOCALES.map((value) => ({ value, label: value }))}
          selected={locales.field.value}
          onToggle={toggleLocale}
          error={errors.locales?.message}
        />
        <ChoiceChips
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
        {options ? (
          <SelectField
            id={`${formId}-owner`}
            label={t('groupForm.owner')}
            hint={t('groupForm.ownerHint')}
            registration={form.register('ownerUid')}
            error={errors.ownerUid?.message}
          >
            <option value="" disabled>
              {t('groupForm.ownerPlaceholder')}
            </option>
            {options.map((option) => (
              <option key={option.uid} value={option.uid}>
                {option.label}
              </option>
            ))}
          </SelectField>
        ) : (
          group && (
            <div className="mt-4">
              <KeyValueList
                label={t('groupForm.owner')}
                items={[
                  { key: 'owner', label: t('groupForm.owner'), value: nameOf(group.ownerUid) },
                ]}
              />
            </div>
          )
        )}
        <ConsoleFormError code={error} />
      </form>
    </ConsoleScreen>
  );
}
