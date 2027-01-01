import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Mail, UserPlus } from 'lucide-react';
import { useId, useState } from 'react';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../../shared/utils/stableErrorCode';
import { ListError, ListLoading } from '../../../../../ui/components/ListState';
import { BUTTON_PRIMARY } from '../../../../../ui/styles/controls';
import { createStaffInviteUseCase } from '../../../application/usecases/createStaffInviteUseCase';
import { refreshStaffTeam, useStaffGroups } from '../../../hooks/useStaffTeamData';
import {
  type StaffInviteForm,
  staffEndsOn,
  staffInviteFormSchema,
} from '../../../schemas/staffTeamSchemas';
import { type ConsoleMe, STAFF_INVITE_PATH } from '../../../types/staffConsole';
import { StaffAccessFields } from '../../fields/StaffAccessFields';
import { ConsoleField } from '../../../../../ui/console/ConsoleField';
import { ConsoleFormError } from '../../../../../ui/console/ConsoleFormError';
import { NoteField } from '../../../../../ui/console/NoteField';
import { ConsoleNote } from '../../../../../ui/console/ConsoleNote';
import { ConsoleScreen } from '../../../../../ui/console/ConsoleScreen';
import { StaffGroupChoice } from '../access/StaffGroupChoice';
import { staffConsolePages } from '../staffConsolePages';

const inviteSchema = staffInviteFormSchema();

/**
 * EQ10: sem e-mail automático (escolha da fase 0): o convite gera um link, mostrado uma vez na página
 * seguinte. O servidor decide para quais grupos a pessoa pode convidar.
 */
export function StaffInviteFormPage({ me, groupId }: { me: ConsoleMe; groupId?: string }) {
  const { t } = useTranslation();
  const formId = useId();
  const groups = useStaffGroups(me);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<StaffInviteForm>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      workEmail: '',
      groupId: groupId ?? '',
      note: '',
      access: 'permanent',
      endsOn: '',
    },
  });
  const group = useController({ control: form.control, name: 'groupId' });
  const access = useController({ control: form.control, name: 'access' });
  const { errors } = form.formState;
  const available = groups.data ?? [];

  const submit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      const note = values.note.trim();
      const issued = await createStaffInviteUseCase({
        workEmail: values.workEmail,
        groupId: values.groupId,
        ...staffEndsOn(values),
        ...(note ? { note } : {}),
      });
      void refreshStaffTeam(me, ['invites']);
      staffConsolePages.replace({
        view: 'inviteCreated',
        email: issued.invite.workEmail ?? values.workEmail,
        expiresAt: issued.invite.expiresAt,
        link: `${window.location.origin}${STAFF_INVITE_PATH}#${issued.token}`,
      });
    } catch (failure) {
      setError(stableErrorCode(failure));
    }
  });

  const body = () => {
    if (groups.loading) return <ListLoading label={t('common.loading')} />;
    if (groups.error) {
      return (
        <ListError
          message={t(`errors.${groups.error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
          onRetry={groups.retry}
        />
      );
    }
    if (available.length === 0) {
      return <ConsoleNote icon={UserPlus}>{t('inviteForm.noGroups')}</ConsoleNote>;
    }
    return (
      <form id={formId} noValidate onSubmit={submit}>
        <ConsoleField
          id={`${formId}-email`}
          type="email"
          label={t('inviteForm.email')}
          icon={Mail}
          registration={form.register('workEmail')}
          error={errors.workEmail?.message}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
        <StaffGroupChoice
          name={`${formId}-group`}
          legend={t('inviteForm.group')}
          groups={available}
          value={group.field.value}
          onChange={group.field.onChange}
          description={(option) => t(`roleNames.${option.roleId}`)}
          error={errors.groupId?.message}
        />
        <StaffAccessFields
          id={formId}
          access={access.field.value}
          onAccessChange={access.field.onChange}
          endsOn={form.register('endsOn')}
          endsOnError={errors.endsOn?.message}
        />
        <NoteField
          label={t('inviteForm.note')}
          registration={form.register('note')}
          error={errors.note?.message}
        />
        <div className="mt-4">
          <ConsoleNote icon={UserPlus}>{t('inviteForm.info')}</ConsoleNote>
        </div>
        <ConsoleFormError code={error} />
      </form>
    );
  };

  return (
    <ConsoleScreen
      footer={
        available.length > 0 && (
          <button
            type="submit"
            form={formId}
            disabled={form.formState.isSubmitting}
            className={cn(
              BUTTON_PRIMARY,
              'w-full min-h-[52px] text-base inline-flex items-center justify-center gap-2'
            )}
          >
            <Link size={18} aria-hidden="true" />
            {t('inviteForm.submit')}
          </button>
        )
      }
    >
      {body()}
    </ConsoleScreen>
  );
}
