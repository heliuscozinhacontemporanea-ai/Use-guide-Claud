import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useUI } from '../../../../shared/stores/useUIStore';
import { cn } from '../../../../shared/utils/cn';
import { ErrorState } from '../../../../ui/components/ErrorState';
import { ListEmpty, ListLoading } from '../../../../ui/components/ListState';
import { SegmentedControl } from '../../../../ui/components/SegmentedControl';
import { BUTTON_PRIMARY, FIELD_LABEL, INPUT } from '../../../../ui/styles/controls';
import { sendAdminNotificationUseCase } from '../../../notifications';
import { getAllPartnersUseCase } from '../../../partners';
import {
  type AdminNotificationFormValues,
  adminNotificationFormSchema,
} from '../../schemas/adminNotificationFormSchema';

interface PartnerOption {
  id: string;
  businessName: string;
}

const RECIPIENT_MODES = ['single', 'multiple', 'all'] as const;

function FieldError({ id, message }: { id: string; message?: string }) {
  const { t } = useTranslation();
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 px-1 text-meta text-danger">
      {t(message)}
    </p>
  );
}

export function AdminNotificationsView() {
  const { t } = useTranslation();
  const { showToast, confirmAction } = useUI();
  const [partners, setPartners] = useState<PartnerOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AdminNotificationFormValues>({
    resolver: zodResolver(adminNotificationFormSchema),
    defaultValues: { recipientMode: 'single', selectedPartnerIds: [], title: '', message: '' },
  });

  const recipientMode = watch('recipientMode');
  const selectedPartnerIds = watch('selectedPartnerIds');

  // biome-ignore lint/correctness/useExhaustiveDependencies: `retryKey` é o gatilho do "tentar de novo".
  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    getAllPartnersUseCase()
      .then((list) => {
        if (active) setPartners(list.map(({ id, businessName }) => ({ id, businessName })));
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retryKey]);

  const changeMode = (mode: AdminNotificationFormValues['recipientMode']) => {
    // A seleção anterior não vale para o novo modo (ex: três marcados em "Vários" e depois
    // "Um parceiro" enviaria para os três).
    setValue('recipientMode', mode);
    setValue('selectedPartnerIds', []);
  };

  const togglePartner = (id: string) => {
    const next =
      recipientMode === 'single'
        ? [id]
        : selectedPartnerIds.includes(id)
          ? selectedPartnerIds.filter((selected) => selected !== id)
          : [...selectedPartnerIds, id];
    setValue('selectedPartnerIds', next, { shouldValidate: true });
  };

  const onSubmit = async (values: AdminNotificationFormValues) => {
    const toAll = values.recipientMode === 'all';
    if (
      toAll &&
      !(await confirmAction(t('adminPanel.notices.confirmMessage', { count: partners.length }), {
        title: t('adminPanel.notices.confirmTitle'),
        confirmLabel: t('adminPanel.notices.send'),
      }))
    ) {
      return;
    }
    try {
      await sendAdminNotificationUseCase({
        recipientIds: toAll ? 'all' : values.selectedPartnerIds,
        title: values.title,
        message: values.message,
      });
      showToast(t('adminPanel.notices.sent'), 'success');
      reset({
        recipientMode: values.recipientMode,
        selectedPartnerIds: [],
        title: '',
        message: '',
      });
    } catch {
      showToast(t('adminPanel.notices.sendError'), 'error');
    }
  };

  if (loading) return <ListLoading label={t('adminPanel.notices.loading')} />;
  if (failed) {
    return (
      <ErrorState
        message={t('adminPanel.notices.loadError')}
        onRetry={() => setRetryKey((key) => key + 1)}
      />
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="mx-auto max-w-lg rounded-card bg-surface border border-line p-4 sm:p-6 space-y-5"
    >
      <div>
        <p className={FIELD_LABEL}>{t('adminPanel.notices.recipient')}</p>
        <SegmentedControl
          label={t('adminPanel.notices.recipient')}
          options={RECIPIENT_MODES.map((mode) => ({
            value: mode,
            label: t(`adminPanel.notices.modes.${mode}`),
          }))}
          value={recipientMode}
          onChange={changeMode}
        />
      </div>

      {partners.length === 0 && <ListEmpty message={t('adminPanel.notices.noPartners')} />}

      {recipientMode !== 'all' && partners.length > 0 && (
        <fieldset>
          <legend className={FIELD_LABEL}>{t('adminPanel.notices.pick')}</legend>
          <div className="max-h-56 overflow-y-auto rounded-control border border-line divide-y divide-line">
            {partners.map((partner) => (
              <label
                key={partner.id}
                className="flex items-center gap-3 px-3 py-2 min-h-11 text-control text-ink break-words cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-inset has-[:focus-visible]:ring-teal-400/50"
              >
                <input
                  type={recipientMode === 'single' ? 'radio' : 'checkbox'}
                  name="notice-partner"
                  checked={selectedPartnerIds.includes(partner.id)}
                  onChange={() => togglePartner(partner.id)}
                  className="size-5 shrink-0 accent-teal-400"
                />
                {partner.businessName || t('adminPanel.notices.unnamed')}
              </label>
            ))}
          </div>
          <FieldError id="notice-partners-error" message={errors.selectedPartnerIds?.message} />
        </fieldset>
      )}

      <div>
        <label htmlFor="notice-title" className={FIELD_LABEL}>
          {t('adminPanel.notices.titleLabel')}
        </label>
        <input
          id="notice-title"
          type="text"
          maxLength={100}
          {...register('title')}
          aria-invalid={Boolean(errors.title)}
          aria-describedby="notice-title-error"
          className={INPUT}
        />
        <FieldError id="notice-title-error" message={errors.title?.message} />
      </div>

      <div>
        <label htmlFor="notice-message" className={FIELD_LABEL}>
          {t('adminPanel.notices.messageLabel')}
        </label>
        <textarea
          id="notice-message"
          maxLength={500}
          rows={4}
          {...register('message')}
          aria-invalid={Boolean(errors.message)}
          aria-describedby="notice-message-error"
          className={cn(INPUT, 'py-2.5 resize-none')}
        />
        <FieldError id="notice-message-error" message={errors.message?.message} />
      </div>

      <button
        type="submit"
        disabled={isSubmitting || partners.length === 0}
        className={cn(BUTTON_PRIMARY, 'w-full min-h-12')}
      >
        {t('adminPanel.notices.send')}
      </button>
    </form>
  );
}
