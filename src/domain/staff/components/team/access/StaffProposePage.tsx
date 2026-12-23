import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound } from 'lucide-react';
import { useId, useState } from 'react';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { cn } from '../../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../../shared/utils/stableErrorCode';
import { ListError, ListLoading } from '../../../../../ui/components/ListState';
import { BUTTON_PRIMARY } from '../../../../../ui/styles/controls';
import { proposeStaffGrantUseCase } from '../../../application/usecases/proposeStaffGrantUseCase';
import { useStaffNames } from '../../../hooks/useStaffNames';
import { refreshStaffTeam, useStaffGroups } from '../../../hooks/useStaffTeamData';
import {
  type StaffProposalForm,
  staffEndsOn,
  staffProposalSchema,
} from '../../../schemas/staffTeamSchemas';
import {
  type ConsoleMe,
  GRANT_PROPOSAL_REASONS,
  type GrantProposalReason,
} from '../../../types/staffConsole';
import { StaffAccessFields } from '../../fields/StaffAccessFields';
import { ChoiceChips } from '../../../../../ui/console/ChoiceChips';
import { ConsoleFormError } from '../../../../../ui/console/ConsoleFormError';
import { NoteField } from '../../../../../ui/console/NoteField';
import { ConsoleNote } from '../../../../../ui/console/ConsoleNote';
import { ConsoleScreen } from '../../../../../ui/console/ConsoleScreen';
import { StaffDecisionIntro } from '../StaffDecisionPage';
import { staffConsolePages } from '../staffConsolePages';
import { StaffGroupChoice } from './StaffGroupChoice';

/**
 * Propor papel: a pessoa entra no papel do grupo escolhido. Papel que pede segunda pessoa espera a
 * aprovação por 24 h; o servidor decide quem pode propor em cada grupo.
 */
export function StaffProposePage({ me, uid, name }: { me: ConsoleMe; uid: string; name: string }) {
  const { t } = useTranslation();
  const formId = useId();
  const nameOf = useStaffNames(me);
  const groups = useStaffGroups(me);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<StaffProposalForm>({
    resolver: zodResolver(staffProposalSchema(GRANT_PROPOSAL_REASONS)),
    defaultValues: { groupId: '', reason: null, note: '', access: 'permanent', endsOn: '' },
  });
  const group = useController({ control: form.control, name: 'groupId' });
  const reason = useController({ control: form.control, name: 'reason' });
  const access = useController({ control: form.control, name: 'access' });
  const { errors } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      const note = values.note.trim();
      const grant = await proposeStaffGrantUseCase({
        uid,
        groupId: values.groupId,
        reason: values.reason as GrantProposalReason,
        ...staffEndsOn(values),
        ...(note ? { note } : {}),
      });
      toast.success(t(grant.status === 'active' ? 'propose.sentActive' : 'propose.sentPending'));
      await refreshStaffTeam(me, ['directory', 'grants']);
      staffConsolePages.back();
    } catch (failure) {
      setError(stableErrorCode(failure));
    }
  });

  const content = () => {
    if (groups.loading) return <ListLoading label={t('common.loading')} />;
    if (groups.error) {
      return (
        <ListError
          message={t(`errors.${groups.error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
          onRetry={groups.retry}
        />
      );
    }
    if ((groups.data ?? []).length === 0) {
      return (
        <div className="mt-4">
          <ConsoleNote icon={KeyRound}>{t('propose.noGroups')}</ConsoleNote>
        </div>
      );
    }
    return (
      <form id={formId} noValidate onSubmit={submit}>
        <StaffGroupChoice
          name={`${formId}-group`}
          legend={t('propose.group')}
          groups={groups.data ?? []}
          value={group.field.value}
          onChange={group.field.onChange}
          description={(option) =>
            t('propose.groupLine', {
              role: t(`roleNames.${option.roleId}`),
              owner: nameOf(option.ownerUid),
            })
          }
          error={errors.groupId?.message}
        />
        <ChoiceChips
          legend={t('common.reason')}
          options={GRANT_PROPOSAL_REASONS.map((value) => ({
            value,
            label: t(`reasons.proposal.${value}`),
          }))}
          selected={reason.field.value ? [reason.field.value] : []}
          onToggle={(value) => reason.field.onChange(value)}
          error={errors.reason?.message}
        />
        <StaffAccessFields
          id={formId}
          access={access.field.value}
          onAccessChange={access.field.onChange}
          endsOn={form.register('endsOn')}
          endsOnError={errors.endsOn?.message}
        />
        <NoteField registration={form.register('note')} error={errors.note?.message} />
        <ConsoleFormError code={error} />
      </form>
    );
  };

  const ready = (groups.data ?? []).length > 0;
  return (
    <ConsoleScreen
      footer={
        ready && (
          <button
            type="submit"
            form={formId}
            disabled={form.formState.isSubmitting}
            className={cn(BUTTON_PRIMARY, 'w-full min-h-[52px] text-base')}
          >
            {t('propose.submit')}
          </button>
        )
      }
    >
      <StaffDecisionIntro heading={name} />
      {content()}
    </ConsoleScreen>
  );
}
