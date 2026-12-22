import { zodResolver } from '@hookform/resolvers/zod';
import { type ReactNode, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useUI } from '../../../../shared/stores/useUIStore';
import { cn } from '../../../../shared/utils/cn';
import { maskCurrency, unmaskCurrency } from '../../../../shared/utils/currencyMask';
import { ErrorState } from '../../../../ui/components/ErrorState';
import { ListLoading } from '../../../../ui/components/ListState';
import { BUTTON_SECONDARY, FIELD_LABEL, INPUT } from '../../../../ui/styles/controls';
import { getAllSubscriptionPlansUseCase } from '../../application/usecases/getAllSubscriptionPlansUseCase';
import { updateSubscriptionPlanUseCase } from '../../application/usecases/updateSubscriptionPlanUseCase';
import { type AdminPlanFormValues, adminPlanFormSchema } from '../../schemas/adminPlanFormSchema';
import type { SubscriptionPlan } from '../../types/admin';

const PLAN_ORDER: SubscriptionPlan['id'][] = ['trial', 'monthly', 'semi-annual', 'annual'];

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div>
      <label htmlFor={id} className={FIELD_LABEL}>
        {label}
      </label>
      {children}
      {error && (
        <p role="alert" className="mt-1.5 px-1 text-meta text-danger">
          {t(error)}
        </p>
      )}
    </div>
  );
}

function AdminPlanCard({ plan }: { plan: SubscriptionPlan }) {
  const { t } = useTranslation();
  const { showToast } = useUI();
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { isSubmitting, errors },
  } = useForm<AdminPlanFormValues>({
    resolver: zodResolver(adminPlanFormSchema),
    defaultValues: {
      name: plan.name,
      price: maskCurrency(String(plan.priceMinor)),
      period: plan.period,
      description: plan.description ?? '',
      isActive: plan.isActive,
    },
  });
  const name = watch('name');

  const onSubmit = async ({ price, ...values }: AdminPlanFormValues) => {
    try {
      await updateSubscriptionPlanUseCase(plan.id, {
        ...values,
        priceMinor: Math.round(unmaskCurrency(price) * 100),
      });
      showToast(t('adminPanel.plans.saved'), 'success');
    } catch {
      showToast(t('adminPanel.plans.saveError'), 'error');
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="rounded-card bg-surface border border-line p-4 space-y-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="min-w-0 text-title font-semibold text-ink break-words">
          {name || plan.name}
        </h2>
        <label className="shrink-0 flex items-center gap-2 min-h-11 text-control text-ink cursor-pointer">
          <input type="checkbox" {...register('isActive')} className="size-5 accent-teal-400" />
          {t('adminPanel.plans.active')}
        </label>
      </div>

      <Field
        id={`plan-name-${plan.id}`}
        label={t('adminPanel.plans.name')}
        error={errors.name?.message}
      >
        <input
          id={`plan-name-${plan.id}`}
          type="text"
          maxLength={200}
          {...register('name')}
          className={INPUT}
        />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field
          id={`plan-price-${plan.id}`}
          label={t('adminPanel.plans.price')}
          error={errors.price?.message}
        >
          <input
            id={`plan-price-${plan.id}`}
            type="text"
            inputMode="numeric"
            maxLength={12}
            value={watch('price')}
            onChange={(event) =>
              setValue('price', maskCurrency(event.target.value), { shouldValidate: true })
            }
            className={INPUT}
          />
        </Field>
        <Field
          id={`plan-period-${plan.id}`}
          label={t('adminPanel.plans.period')}
          error={errors.period?.message}
        >
          <input
            id={`plan-period-${plan.id}`}
            type="text"
            maxLength={50}
            {...register('period')}
            className={INPUT}
          />
        </Field>
      </div>

      <Field id={`plan-description-${plan.id}`} label={t('adminPanel.plans.description')}>
        <textarea
          id={`plan-description-${plan.id}`}
          maxLength={300}
          rows={2}
          {...register('description')}
          className={cn(INPUT, 'py-2.5 resize-none')}
        />
      </Field>

      <button
        type="submit"
        disabled={isSubmitting}
        aria-label={t('adminPanel.plans.saveLabel', { name: name || plan.name })}
        className={cn(BUTTON_SECONDARY, 'w-full min-h-12')}
      >
        {t('adminPanel.plans.save')}
      </button>
    </form>
  );
}

export function AdminPlansView() {
  const { t } = useTranslation();
  const [plans, setPlans] = useState<SubscriptionPlan[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `retryKey` é o gatilho do "tentar de novo".
  useEffect(() => {
    let active = true;
    setPlans(null);
    setFailed(false);
    getAllSubscriptionPlansUseCase()
      .then((loaded) => {
        if (active) setPlans(loaded);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [retryKey]);

  const retry = () => setRetryKey((key) => key + 1);
  if (failed) return <ErrorState message={t('adminPanel.plans.loadError')} onRetry={retry} />;
  if (!plans) return <ListLoading label={t('adminPanel.plans.loading')} />;

  const missing = PLAN_ORDER.filter((id) => !plans.some((plan) => plan.id === id));
  if (missing.length > 0) {
    return (
      <ErrorState
        message={t('adminPanel.plans.missing', { plans: missing.join(', ') })}
        onRetry={retry}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {PLAN_ORDER.map((id) => plans.find((plan) => plan.id === id)).map(
        (plan) => plan && <AdminPlanCard key={plan.id} plan={plan} />
      )}
    </div>
  );
}
