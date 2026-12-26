import { zodResolver } from '@hookform/resolvers/zod';
import { Clock, Lock, type LucideIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { Dialog } from '../../../../ui/components/Dialog';
import { E164PhoneField } from '../../../../ui/components/E164PhoneField';
import { SegmentedControl } from '../../../../ui/components/SegmentedControl';
import { BUTTON_PRIMARY, INPUT } from '../../../../ui/styles/controls';
import { informRefundPixKeyUseCase } from '../../application/usecases/informRefundPixKeyUseCase';
import { useMyRefundRecoveries } from '../../hooks/myRefundRecoveriesContext';
import { type RefundPixKeyForm, refundPixKeySchema } from '../../schemas/refundPixKeySchema';
import { type MyRefundRecovery, PIX_KEY_KINDS } from '../../types/refundRecovery';
import { recipientContext, refundPixKeyErrorKey } from '../../utils/refundRecoveryView';

/** Para onde enviar o Pix de um reembolso recusado (tela r2) ou de uma venda: e-mail, telefone ou chave aleatória. */
export function RefundPixKeySheet({
  recovery,
  open,
  onClose,
}: {
  recovery: MyRefundRecovery;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Dialog
      size="full"
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={t('refundRecovery.sheet.title')}
    >
      <PixKeyForm recovery={recovery} onSent={onClose} />
    </Dialog>
  );
}

function PixKeyForm({ recovery, onSent }: { recovery: MyRefundRecovery; onSent: () => void }) {
  const { t, i18n } = useTranslation();
  const partner = recipientContext(recovery);
  const id = useId();
  const { update, reload } = useMyRefundRecoveries();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<RefundPixKeyForm>({
    resolver: zodResolver(refundPixKeySchema),
    defaultValues: { kind: 'email', value: '' },
  });
  const kind = form.watch('kind');
  const invalid = form.formState.errors.value?.message;
  const sending = form.formState.isSubmitting;

  const submit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      update(await informRefundPixKeyUseCase(recovery.id, values));
      onSent();
    } catch (failure) {
      const key = refundPixKeyErrorKey(failure);
      setError(key);
      // A equipe já está com a chave, ou o banco aceitou nesse meio-tempo: a compra mostra o passo novo.
      if (key.endsWith('RECOVERY_WRONG_STEP')) void reload();
    }
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-1 flex-col gap-4">
      <header>
        <h3 className="font-display text-heading font-bold text-ink">
          {formatMoneyMinor(recovery.amountMinor, i18n.language)}
        </h3>
        <p className="text-meta text-ink-muted break-words">
          {t('refundRecovery.sheet.refundOf', { title: recovery.title, ...partner })}
        </p>
      </header>
      <SegmentedControl
        label={t('refundRecovery.sheet.kindLabel')}
        value={kind}
        onChange={(next) => {
          setError(null);
          form.reset({ kind: next, value: '' });
        }}
        options={PIX_KEY_KINDS.map((value) => ({
          value,
          label: t(`refundRecovery.sheet.kinds.${value}`),
        }))}
      />
      <div>
        <label htmlFor={id} className="mb-2 block text-meta font-semibold text-ink-muted">
          {t(`refundRecovery.sheet.kinds.${kind}`)}
        </label>
        {kind === 'phone' ? (
          <Controller
            control={form.control}
            name="value"
            render={({ field }) => (
              <E164PhoneField
                id={id}
                value={field.value}
                onChange={(value) => field.onChange(value ?? '')}
                error={invalid}
              />
            )}
          />
        ) : (
          <>
            <input
              key={kind}
              id={id}
              {...form.register('value')}
              type={kind === 'email' ? 'email' : 'text'}
              inputMode={kind === 'email' ? 'email' : 'text'}
              autoComplete={kind === 'email' ? 'email' : 'off'}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={100}
              aria-invalid={Boolean(invalid)}
              aria-describedby={cn(invalid && `${id}-error`, `${id}-hint`)}
              className={cn(
                INPUT,
                'min-h-12 text-body',
                invalid && 'border-danger focus-visible:ring-danger/40'
              )}
            />
            {invalid && (
              <p id={`${id}-error`} role="alert" className="mt-1.5 px-1 text-caption text-danger">
                {t(invalid)}
              </p>
            )}
          </>
        )}
        <p id={`${id}-hint`} className="mt-2 text-meta text-ink-muted">
          {t('refundRecovery.sheet.hint', partner)}
        </p>
      </div>
      <ul className="space-y-3">
        <Fact icon={Lock} text={t('refundRecovery.sheet.privacy')} />
        <Fact icon={Clock} text={t('refundRecovery.sheet.deadline')} />
      </ul>
      <div className="mt-auto space-y-3 pt-2">
        {error && (
          <p role="alert" className="text-meta text-danger">
            {t(error, partner)}
          </p>
        )}
        <button
          type="submit"
          disabled={sending}
          className={cn(BUTTON_PRIMARY, 'w-full min-h-[52px] text-base')}
        >
          {t(sending ? 'refundRecovery.sheet.sending' : 'refundRecovery.sheet.submit')}
        </button>
      </div>
    </form>
  );
}

function Fact({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <li className="flex items-start gap-3 text-control text-ink">
      <Icon size={18} aria-hidden="true" className="mt-px shrink-0 text-accent" />
      <span className="min-w-0">{text}</span>
    </li>
  );
}
