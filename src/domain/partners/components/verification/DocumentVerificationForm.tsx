import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { type ReactNode, useId } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { maskCpfCnpj } from '../../../../shared/utils/documentValidator';
import { BUTTON_PRIMARY, INPUT } from '../../../../ui/styles/controls';
import {
  type DocumentVerificationFormValues,
  documentVerificationFormSchema,
  EMPTY_DOCUMENT_VERIFICATION_FORM,
} from '../../schemas/listingVerificationFormSchema';
import { VerificationFileField } from './VerificationFileField';
import { VerificationRadioGroup } from './VerificationRadioGroup';

interface DocumentVerificationFormProps {
  submitting: boolean;
  onSubmit: (values: DocumentVerificationFormValues) => Promise<void>;
  /** Antes do botão: aceite dos Termos e aviso do "Assumir anúncio" (D35). */
  extra?: ReactNode;
  submitLabel?: string;
  /** Perfil de produtor (opção A de 2026-11-30): só CNPJ, sem a escolha de CPF. */
  cnpjOnly?: boolean;
}

const LABEL = 'block text-meta font-semibold text-ink';
const HINT = 'text-meta text-ink-muted';
const ERROR = 'text-meta text-danger';

export function DocumentVerificationForm({
  submitting,
  onSubmit,
  extra,
  submitLabel,
  cnpjOnly = false,
}: DocumentVerificationFormProps) {
  const { t } = useTranslation();
  const documentId = useId();
  const cadasturId = useId();
  const { control, register, handleSubmit, watch, setValue, formState } =
    useForm<DocumentVerificationFormValues>({
      resolver: zodResolver(documentVerificationFormSchema),
      defaultValues: EMPTY_DOCUMENT_VERIFICATION_FORM,
    });
  const documentType = watch('documentType');
  const holderRole = watch('holderRole');
  const errors = formState.errors;
  const errorText = (message?: string) => (message ? t(message) : undefined);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {!cnpjOnly && (
        <Controller
          control={control}
          name="documentType"
          render={({ field }) => (
            <VerificationRadioGroup
              legend={t('verification.form.documentType')}
              name={field.name}
              value={field.value}
              options={[
                { value: 'cnpj', label: t('verification.form.cnpj') },
                { value: 'cpf', label: t('verification.form.cpf') },
              ]}
              onChange={(value) => {
                field.onChange(value);
                setValue('document', '');
              }}
            />
          )}
        />
      )}
      <p className={HINT}>
        {t(cnpjOnly ? 'verification.form.producerCnpjHint' : 'verification.form.cnpjHint')}
      </p>

      <div className="space-y-1.5">
        <label htmlFor={documentId} className={LABEL}>
          {cnpjOnly ? t('verification.form.cnpj') : t('verification.form.document')}
        </label>
        <input
          id={documentId}
          inputMode="numeric"
          autoComplete="off"
          maxLength={documentType === 'cnpj' ? 18 : 14}
          className={cn(INPUT, errors.document && 'border-danger-line')}
          {...register('document', {
            onChange: (event) => setValue('document', maskCpfCnpj(event.target.value)),
          })}
        />
        {errors.document && <p className={ERROR}>{errorText(errors.document.message)}</p>}
      </div>

      <Controller
        control={control}
        name="holderRole"
        render={({ field }) => (
          <VerificationRadioGroup
            legend={t('verification.form.holderRole')}
            name={field.name}
            value={field.value}
            error={errorText(errors.holderRole?.message)}
            options={[
              { value: 'owner', label: t('verification.form.owner') },
              { value: 'representative', label: t('verification.form.representative') },
            ]}
            onChange={field.onChange}
          />
        )}
      />

      <div className="space-y-3">
        <h4 className="text-meta font-semibold text-ink">{t('verification.form.filesTitle')}</h4>
        <p className={HINT}>{t('verification.form.fileHint')}</p>
        {documentType === 'cnpj' && (
          <Controller
            control={control}
            name="cnpjCard"
            render={({ field }) => (
              <VerificationFileField
                label={t('verification.files.cnpjCard')}
                file={field.value}
                error={errorText(errors.cnpjCard?.message)}
                onChange={field.onChange}
              />
            )}
          />
        )}
        <Controller
          control={control}
          name="identity"
          render={({ field }) => (
            <VerificationFileField
              label={t('verification.files.identity')}
              file={field.value}
              error={errorText(errors.identity?.message)}
              onChange={field.onChange}
            />
          )}
        />
        {documentType === 'cpf' && <p className={HINT}>{t('verification.form.cpfReuseHint')}</p>}
        {holderRole === 'representative' && (
          <Controller
            control={control}
            name="authorization"
            render={({ field }) => (
              <VerificationFileField
                label={t('verification.files.authorization')}
                file={field.value}
                error={errorText(errors.authorization?.message)}
                onChange={field.onChange}
              />
            )}
          />
        )}
      </div>

      <div className="space-y-1.5">
        <label htmlFor={cadasturId} className={LABEL}>
          {t('verification.form.cadastur')}
        </label>
        <input
          id={cadasturId}
          maxLength={30}
          autoComplete="off"
          className={INPUT}
          {...register('cadastur')}
        />
        <p className={HINT}>{t('verification.form.cadasturHint')}</p>
      </div>

      {extra}
      <button
        type="submit"
        disabled={submitting}
        className={`${BUTTON_PRIMARY} press w-full min-h-12 inline-flex items-center justify-center gap-2`}
      >
        {submitting && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
        {submitting
          ? t('verification.form.submitting')
          : (submitLabel ?? t('verification.form.submit'))}
      </button>
    </form>
  );
}
