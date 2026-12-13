import { zodResolver } from '@hookform/resolvers/zod';
import { LockKeyhole } from 'lucide-react';
import { useId, useState } from 'react';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { cn } from '../../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../../shared/utils/stableErrorCode';
import { KeyValueList } from '../../../../../ui/components/KeyValueList';
import { ListError, ListLoading } from '../../../../../ui/components/ListState';
import { SegmentedControl } from '../../../../../ui/components/SegmentedControl';
import { BUTTON_DANGER, BUTTON_PRIMARY } from '../../../../../ui/styles/controls';
import { decideStaffGrantUseCase } from '../../../application/usecases/decideStaffGrantUseCase';
import { useStaffNames } from '../../../hooks/useStaffNames';
import {
  refreshStaffTeam,
  useStaffGroups,
  useStaffPendingGrants,
} from '../../../hooks/useStaffTeamData';
import { type StaffDecisionForm, staffDecisionSchema } from '../../../schemas/staffTeamSchemas';
import {
  type ConsoleMe,
  GRANT_APPROVAL_REASONS,
  GRANT_REJECTION_REASONS,
  type GrantApprovalReason,
  type GrantDecisionInput,
  type GrantRejectionReason,
  type StaffGrantView,
} from '../../../types/staffConsole';
import { formatStaffWhen } from '../../../utils/formatStaffWhen';
import { formatStaffDate } from '../../../utils/staffDates';
import { staffScopeText } from '../../../utils/staffText';
import { StaffChoiceChips } from '../../fields/StaffChoiceChips';
import { StaffFormError } from '../../fields/StaffFormError';
import { StaffNoteField } from '../../fields/StaffNoteField';
import { StaffNote } from '../../layout/StaffNote';
import { StaffPage } from '../../layout/StaffPage';
import { staffConsolePages } from '../staffConsolePages';
import { StaffSelfApproveSheet } from './StaffSelfApproveSheet';

type Choice = 'approve' | 'reject';

// As pílulas trocam com a decisão (e o motivo volta a vazio); o esquema aceita as duas listas.
const decisionSchema = staffDecisionSchema([...GRANT_APPROVAL_REASONS, ...GRANT_REJECTION_REASONS]);

/** EQ9b: mostra exatamente o que será concedido; a proposta não muda depois de enviada (§7.11). */
export function StaffDecidePage({ me, grantId }: { me: ConsoleMe; grantId: string }) {
  const { t } = useTranslation();
  const pending = useStaffPendingGrants(me);
  const grant = pending.data?.find((item) => item.id === grantId);
  if (grant) return <Decide me={me} grant={grant} />;
  return (
    <StaffPage>
      {pending.loading ? (
        <ListLoading label={t('common.loading')} />
      ) : (
        <ListError
          message={t(`errors.${pending.error ?? 'GRANT_NOT_PENDING'}`, {
            defaultValue: t('errors.INTERNAL_ERROR'),
          })}
          onRetry={pending.retry}
        />
      )}
    </StaffPage>
  );
}

function Decide({ me, grant }: { me: ConsoleMe; grant: StaffGrantView }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const formId = useId();
  const nameOf = useStaffNames(me);
  const group = useStaffGroups(me).data?.find((item) => item.id === grant.groupId);
  const role = t(`roleNames.${grant.roleId}`);
  const [choice, setChoice] = useState<Choice>('approve');
  const [error, setError] = useState<string | null>(null);
  const [stepUp, setStepUp] = useState<GrantDecisionInput | null>(null);
  const reasons = choice === 'approve' ? GRANT_APPROVAL_REASONS : GRANT_REJECTION_REASONS;
  const form = useForm<StaffDecisionForm>({
    resolver: zodResolver(decisionSchema),
    defaultValues: { reason: null, note: '' },
  });
  const reason = useController({ control: form.control, name: 'reason' });

  const decide = async (input: GrantDecisionInput) => {
    await decideStaffGrantUseCase(grant.id, input);
    toast.success(t(input.approve ? 'decide.approved' : 'decide.rejected'));
    await refreshStaffTeam(me, ['grants', 'directory']);
    staffConsolePages.back();
  };

  const submit = form.handleSubmit(async (values) => {
    setError(null);
    const note = values.note.trim();
    const input: GrantDecisionInput =
      choice === 'approve'
        ? { approve: true, reason: values.reason as GrantApprovalReason, ...(note ? { note } : {}) }
        : {
            approve: false,
            reason: values.reason as GrantRejectionReason,
            ...(note ? { note } : {}),
          };
    try {
      await decide(input);
    } catch (failure) {
      const code = stableErrorCode(failure);
      // Ninguém mais aprova o papel: aprovar sozinho pede a senha e o código de novo (EQ9c).
      if (code === 'STEP_UP_REQUIRED') setStepUp(input);
      else setError(code);
    }
  });

  const facts = (
    <KeyValueList
      label={t('decide.title')}
      items={[
        { key: 'person', label: t('decide.person'), value: nameOf(grant.uid) },
        { key: 'role', label: t('decide.role'), value: role },
        { key: 'group', label: t('decide.group'), value: group?.name ?? t('common.none') },
        {
          key: 'scope',
          label: t('decide.scope'),
          value: group ? staffScopeText(group.scope, t, locale) : t('common.none'),
        },
        {
          key: 'access',
          label: t('decide.access'),
          value: grant.endsAt
            ? t('decide.accessTemporary', { date: formatStaffDate(grant.endsAt, locale) })
            : t('decide.accessPermanent'),
        },
        {
          key: 'proposedBy',
          label: t('decide.proposedBy'),
          value: t('decide.proposedValue', {
            name: nameOf(grant.proposedBy),
            when: formatStaffWhen(grant.proposedAt, t, locale),
          }),
        },
        {
          key: 'reason',
          label: t('decide.reason'),
          value: t(`reasons.proposal.${grant.reason}`, { defaultValue: grant.reason }),
        },
      ]}
    />
  );

  if (!grant.canDecide) {
    return (
      <StaffPage>
        {facts}
        <div className="mt-4">
          <StaffNote icon={LockKeyhole}>{t('decide.cannotDecide')}</StaffNote>
        </div>
      </StaffPage>
    );
  }

  return (
    <StaffPage
      footer={
        <button
          type="submit"
          form={formId}
          disabled={form.formState.isSubmitting}
          className={cn(
            choice === 'approve' ? BUTTON_PRIMARY : BUTTON_DANGER,
            'w-full min-h-[52px] text-base'
          )}
        >
          {t(choice === 'approve' ? 'decide.approve' : 'decide.reject')}
        </button>
      }
    >
      {facts}
      <div className="mt-5">
        <SegmentedControl
          label={t('decide.decision')}
          options={[
            { value: 'approve', label: t('decide.approve') },
            { value: 'reject', label: t('decide.reject') },
          ]}
          value={choice}
          onChange={(next) => {
            setChoice(next);
            setError(null);
            form.reset({ reason: null, note: form.getValues('note') });
          }}
        />
      </div>
      <form id={formId} noValidate onSubmit={submit}>
        <StaffChoiceChips
          legend={t('common.reason')}
          options={reasons.map((value) => ({
            value,
            label: t(`reasons.${choice === 'approve' ? 'approval' : 'rejection'}.${value}`),
          }))}
          selected={reason.field.value ? [reason.field.value] : []}
          onToggle={(value) => reason.field.onChange(value)}
          error={form.formState.errors.reason?.message}
        />
        <StaffNoteField
          registration={form.register('note')}
          error={form.formState.errors.note?.message}
        />
        <StaffFormError code={error} />
      </form>
      <StaffSelfApproveSheet
        open={stepUp !== null}
        role={role}
        onOpenChange={(open) => !open && setStepUp(null)}
        onConfirmed={async () => {
          if (stepUp) await decide(stepUp);
        }}
      />
    </StaffPage>
  );
}
