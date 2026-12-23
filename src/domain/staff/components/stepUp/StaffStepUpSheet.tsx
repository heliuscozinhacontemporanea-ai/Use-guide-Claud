import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { cn } from '../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { Dialog } from '../../../../ui/components/Dialog';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { confirmStaffSecondFactorUseCase } from '../../application/usecases/confirmStaffSecondFactorUseCase';
import { reauthenticateStaffUseCase } from '../../application/usecases/reauthenticateStaffUseCase';
import type { SecondFactorMethod } from '../../types/staffSession';
import { StaffCodeForm } from '../fields/StaffCodeForm';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';
import { StaffPasswordField } from '../fields/StaffPasswordField';

const passwordSchema = z.object({ password: z.string().min(1, 'validation.required') });
type PasswordForm = z.infer<typeof passwordSchema>;

export interface StaffStepUpSheetProps {
  open: boolean;
  title: string;
  description: string;
  submitLabel: string;
  onOpenChange: (open: boolean) => void;
  onConfirmed: () => Promise<void>;
}

/**
 * A senha e o código do app autenticador de novo, antes de uma decisão de dinheiro ou de decidir sozinho
 * (EQ9c, D54; §7.10 A07, §7.11). O servidor confere o prazo da entrada; a Auditoria marca.
 */
export function StaffStepUpSheet({
  open,
  title,
  description,
  submitLabel,
  onOpenChange,
  onConfirmed,
}: StaffStepUpSheetProps) {
  const { t } = useTranslation();
  const [method, setMethod] = useState<SecondFactorMethod | null>(null);
  const change = (next: boolean) => {
    if (!next) setMethod(null);
    onOpenChange(next);
  };
  return (
    <Dialog open={open} onOpenChange={change} size="full" title={title} description={description}>
      {method ? (
        <>
          <p className="mb-2 text-meta text-ink-muted">
            {t(method === 'sms' ? 'code.smsIntro' : 'code.intro')}
          </p>
          <StaffCodeForm
            submitLabel={submitLabel}
            onConfirm={async (code) => {
              await confirmStaffSecondFactorUseCase(code);
              await onConfirmed();
              change(false);
            }}
          />
        </>
      ) : (
        <PasswordStep
          onSecondFactor={setMethod}
          onSignedIn={async () => {
            await onConfirmed();
            change(false);
          }}
        />
      )}
    </Dialog>
  );
}

function PasswordStep({
  onSecondFactor,
  onSignedIn,
}: {
  onSecondFactor: (method: SecondFactorMethod) => void;
  onSignedIn: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const id = useId();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: '' },
  });
  const submit = form.handleSubmit(async ({ password }) => {
    setError(null);
    try {
      const result = await reauthenticateStaffUseCase(password);
      if (result.status === 'secondFactor') onSecondFactor(result.method);
      else await onSignedIn();
    } catch (failure) {
      setError(stableErrorCode(failure));
    }
  });
  return (
    <form noValidate onSubmit={submit}>
      <p className="text-meta text-ink-muted">{t('reauth.intro')}</p>
      <StaffPasswordField
        id={`${id}-password`}
        label={t('signIn.password')}
        registration={form.register('password')}
        error={form.formState.errors.password?.message}
        autoComplete="current-password"
      />
      <ConsoleFormError code={error} />
      <button
        type="submit"
        disabled={form.formState.isSubmitting}
        className={cn(BUTTON_PRIMARY, 'mt-5 w-full min-h-[52px] text-base')}
      >
        {t('reauth.submit')}
      </button>
    </form>
  );
}
