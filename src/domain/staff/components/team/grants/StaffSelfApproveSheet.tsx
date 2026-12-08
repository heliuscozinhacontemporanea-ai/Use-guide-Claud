import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { cn } from '../../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../../shared/utils/stableErrorCode';
import { Dialog } from '../../../../../ui/components/Dialog';
import { BUTTON_PRIMARY } from '../../../../../ui/styles/controls';
import { confirmStaffSecondFactorUseCase } from '../../../application/usecases/confirmStaffSecondFactorUseCase';
import { reauthenticateStaffUseCase } from '../../../application/usecases/reauthenticateStaffUseCase';
import type { SecondFactorMethod } from '../../../types/staffSession';
import { StaffCodeForm } from '../../fields/StaffCodeForm';
import { StaffFormError } from '../../fields/StaffFormError';
import { StaffPasswordField } from '../../fields/StaffPasswordField';

const passwordSchema = z.object({ password: z.string().min(1, 'validation.required') });
type PasswordForm = z.infer<typeof passwordSchema>;

/**
 * EQ9c: aprovar sozinho, quando ninguém mais aprova o papel (§7.11). A senha e o código do app
 * autenticador de novo; o servidor aceita a entrada por 5 minutos e a Auditoria marca.
 */
export function StaffSelfApproveSheet({
  open,
  role,
  onOpenChange,
  onConfirmed,
}: {
  open: boolean;
  role: string;
  onOpenChange: (open: boolean) => void;
  onConfirmed: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const [method, setMethod] = useState<SecondFactorMethod | null>(null);
  const change = (next: boolean) => {
    if (!next) setMethod(null);
    onOpenChange(next);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={change}
      size="full"
      title={t('selfApprove.heading')}
      description={t('selfApprove.body', { role })}
    >
      {method ? (
        <>
          <p className="mb-2 text-meta text-ink-muted">
            {t(method === 'sms' ? 'code.smsIntro' : 'code.intro')}
          </p>
          <StaffCodeForm
            submitLabel={t('selfApprove.submit')}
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
      <StaffFormError code={error} />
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
