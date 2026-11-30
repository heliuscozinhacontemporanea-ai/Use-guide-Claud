import { Loader2 } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BUTTON_PRIMARY, INPUT } from '../../../../ui/styles/controls';
import type { VerificationListingOption } from './verificationListingOption';

interface LinkedVerificationFormProps {
  /** Estabelecimentos da conta; o diálogo só mostra este formulário quando há algum. */
  sources: VerificationListingOption[];
  initialSourceId: string | null;
  submitting: boolean;
  onSubmit: (sourceItemId: string) => Promise<void>;
}

/** Perfil de produtor que usa o documento de um estabelecimento da conta (P6). */
export function LinkedVerificationForm({
  sources,
  initialSourceId,
  submitting,
  onSubmit,
}: LinkedVerificationFormProps) {
  const { t } = useTranslation();
  const selectId = useId();
  const [sourceId, setSourceId] = useState(initialSourceId ?? '');
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!sourceId) {
          setError(t('verification.validation.sourceRequired'));
          return;
        }
        setError(null);
        await onSubmit(sourceId);
      }}
    >
      <p className="text-body text-ink-muted">{t('verification.form.linkedText')}</p>
      <div className="space-y-1.5">
        <label htmlFor={selectId} className="block text-meta font-semibold text-ink">
          {t('verification.form.source')}
        </label>
        <select
          id={selectId}
          value={sourceId}
          onChange={(event) => setSourceId(event.target.value)}
          className={INPUT}
        >
          <option value="">{t('verification.form.sourcePlaceholder')}</option>
          {sources.map((source) => (
            <option key={source.id} value={source.id}>
              {source.name}
            </option>
          ))}
        </select>
        {error && <p className="text-meta text-danger">{error}</p>}
      </div>
      <button
        type="submit"
        disabled={submitting}
        className={`${BUTTON_PRIMARY} w-full min-h-12 inline-flex items-center justify-center gap-2`}
      >
        {submitting && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
        {submitting ? t('verification.form.submitting') : t('verification.form.submit')}
      </button>
    </form>
  );
}
