import { zodResolver } from '@hookform/resolvers/zod';
import { LockKeyhole, User, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { PushStack } from '../../../../ui/layouts/stack/PushStack';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { acceptStaffInviteUseCase } from '../../application/usecases/acceptStaffInviteUseCase';
import {
  type StaffInviteNameForm as Form,
  staffInviteNameSchema,
} from '../../schemas/staffAccessSchemas';
import { ConsoleField } from '../../../../ui/console/ConsoleField';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';
import { StaffBrandHeader } from '../layout/StaffBrandHeader';
import { ConsoleNote } from '../../../../ui/console/ConsoleNote';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';

const FORM_ID = 'staff-invite-form';
const TOKEN = /^[A-Za-z0-9_-]{32,128}$/;

let inviteToken: string | null | undefined;

/**
 * O convite chega depois do `#` (CV1): o navegador não manda essa parte ao servidor nem a outros
 * sites. Lido uma vez, sai do endereço e do histórico; o StrictMode chama o inicializador duas vezes,
 * por isso o valor fica guardado aqui.
 */
function takeInviteToken(): string | null {
  if (inviteToken !== undefined) return inviteToken;
  const token = window.location.hash.slice(1);
  if (window.location.hash) {
    window.history.replaceState(window.history.state, '', window.location.pathname);
  }
  inviteToken = TOKEN.test(token) ? token : null;
  return inviteToken;
}

/** CV1: a pessoa escreve o nome na equipe; o grupo e o papel vêm no convite. */
export function StaffAcceptInviteScreen() {
  const { t } = useTranslation();
  const [token] = useState(takeInviteToken);
  const [error, setError] = useState<string | null>(null);
  // Envio barrado na validação: o erro do envio anterior não fica na tela junto do erro do campo.
  const clearError = () => setError(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(staffInviteNameSchema) });

  const submit = handleSubmit(async ({ displayName }) => {
    if (!token) return;
    setError(null);
    try {
      await acceptStaffInviteUseCase(token, displayName);
    } catch (failure) {
      setError(stableErrorCode(failure));
    }
  }, clearError);

  const page = (
    <ConsoleScreen
      navBar={false}
      footer={
        token ? (
          <button
            type="submit"
            form={FORM_ID}
            disabled={isSubmitting}
            className={cn(BUTTON_PRIMARY, 'w-full min-h-[52px] text-base')}
          >
            {t('common.continue')}
          </button>
        ) : undefined
      }
    >
      <StaffBrandHeader
        icon={UserPlus}
        title={t('invite.heading')}
        subtitle={t('invite.subtitle')}
      />
      {token ? (
        <form id={FORM_ID} noValidate onSubmit={submit} className="mt-7">
          <ConsoleField
            id="staff-invite-name"
            label={t('invite.nameLabel')}
            icon={User}
            registration={register('displayName')}
            error={errors.displayName?.message}
            hint={t('invite.nameHint')}
            autoComplete="name"
            maxLength={40}
            enterKeyHint="go"
          />
          <ConsoleFormError code={error} />
          <div className="mt-4">
            <ConsoleNote icon={LockKeyhole} tone="info">
              {t('invite.note')}
            </ConsoleNote>
          </div>
        </form>
      ) : (
        <div className="mt-7">
          <ConsoleNote icon={LockKeyhole} tone="info">
            {t('invite.missingToken')}
          </ConsoleNote>
        </div>
      )}
    </ConsoleScreen>
  );
  return (
    <PushStack
      entries={[{ key: 'invite', navBar: false, bare: true, render: () => page }]}
      backLabel={t('settings.back')}
      onBack={() => undefined}
    />
  );
}
