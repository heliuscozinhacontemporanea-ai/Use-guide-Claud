import { AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextButton } from '../../../ui/components/TextButton';
import { BUTTON_DANGER, FIELD_LABEL, INPUT } from '../../../ui/styles/controls';
import { PASSWORD_MAX_LENGTH, type SignInMethod } from '../../auth';
import type { DeletionProof } from '../application/usecases/deleteCurrentUserUseCase';
import { DeletionCodeStep } from './DeletionCodeStep';

/**
 * Excluir a conta: a pessoa prova que é ela com a senha, na janela do Google ou com o código do e-mail
 * (D56). Quem não lembra a senha também pode usar o código.
 */
export function DeleteAccountSection({
  email,
  method,
  isPartner,
  isLoading,
  open,
  onOpenChange,
  onDelete,
}: {
  email: string;
  method: SignInMethod;
  isPartner: boolean;
  isLoading: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete: (proof: DeletionProof) => void;
}) {
  const { t } = useTranslation();
  const ids = useId();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [byCode, setByCode] = useState(method === 'code');
  const [confirmed, setConfirmed] = useState(false);
  const byPassword = method === 'password' && !byCode;

  if (!open) {
    return (
      <div className="flex justify-center">
        <TextButton tone="danger" onClick={() => onOpenChange(true)}>
          {t('account.delete.action')}
        </TextButton>
      </div>
    );
  }

  const close = () => {
    onOpenChange(false);
    setPassword('');
    setByCode(method === 'code');
    setConfirmed(false);
  };
  const proof = (): DeletionProof => {
    if (byCode) return { method: 'code' };
    return method === 'google' ? { method } : { method: 'password', password };
  };
  const ready = byCode ? confirmed : !byPassword || password !== '';

  return (
    <section
      aria-labelledby={`${ids}-title`}
      className="p-4 rounded-card bg-danger-soft border border-danger-line flex flex-col gap-3"
    >
      <h3
        id={`${ids}-title`}
        className="flex items-center gap-2 text-body font-semibold text-danger"
      >
        <AlertTriangle size={20} className="shrink-0" aria-hidden="true" />
        {t('account.delete.title')}
      </h3>
      <p className="text-meta text-ink">
        {t('account.delete.message')}
        {isPartner && ` ${t('account.delete.partnerNote')}`}
      </p>
      {byPassword && (
        <div>
          <label htmlFor={`${ids}-password`} className={FIELD_LABEL}>
            {t('account.delete.passwordLabel')}
          </label>
          <div className="relative">
            <input
              id={`${ids}-password`}
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              maxLength={PASSWORD_MAX_LENGTH}
              className={`${INPUT} pr-12`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? t('account.hidePassword') : t('account.showPassword')}
              className="absolute right-0 top-0 w-11 h-11 flex items-center justify-center text-ink-muted rounded-control focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
            >
              {showPassword ? (
                <EyeOff size={20} aria-hidden="true" />
              ) : (
                <Eye size={20} aria-hidden="true" />
              )}
            </button>
          </div>
          <TextButton tone="accent" onClick={() => setByCode(true)}>
            {t('account.delete.useCode')}
          </TextButton>
        </div>
      )}
      {byCode && (
        <DeletionCodeStep
          email={email}
          confirmed={confirmed}
          onConfirmed={() => setConfirmed(true)}
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onDelete(proof())}
          disabled={isLoading || !ready}
          className={`${BUTTON_DANGER} flex-1`}
        >
          {isLoading ? t('account.delete.deleting') : t('account.delete.confirm')}
        </button>
        <TextButton onClick={close}>{t('account.delete.cancel')}</TextButton>
      </div>
    </section>
  );
}
