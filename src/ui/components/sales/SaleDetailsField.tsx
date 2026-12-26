import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { readTranslatedText, type TranslatedTextView } from '../../../shared/utils/localizedText';
import { SALE_DETAILS_MAX } from '../../../shared/utils/saleDetails';
import { FIELD_LABEL, INPUT } from '../../styles/controls';
import { StatusText } from '../StatusText';

/** O que o lote ou a oferta oferece, escrito no idioma da tela; vira o "Detalhes" do anúncio (D57). */
export function SaleDetailsField({
  label,
  value,
  onChange,
  saved,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Texto já salvo: diz qual versão está aberta e o que muda ao salvar (AGENTS.md §12.6). */
  saved?: TranslatedTextView;
  error?: string | null;
}) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const version = saved ? readTranslatedText(saved, i18n.language).state : 'original';
  return (
    <div>
      <label htmlFor={id} className={FIELD_LABEL}>
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={SALE_DETAILS_MAX}
        rows={4}
        placeholder={t('salesPolicy.details.placeholder')}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-hint`}
        className={`${INPUT} py-2.5`}
      />
      <div id={`${id}-hint`} className="mt-1.5 space-y-1 px-1 text-meta text-ink-muted">
        {error && (
          <p role="alert">
            <StatusText tone="danger">{error}</StatusText>
          </p>
        )}
        <p>
          {t('salesPolicy.details.hint')}{' '}
          <span className="tabular-nums">
            {t('salesPolicy.details.counter', { count: value.length, max: SALE_DETAILS_MAX })}
          </span>
        </p>
        {version === 'translated' && <p>{t('salesPolicy.details.translation')}</p>}
        {version === 'untranslated' && <p>{t('salesPolicy.details.untranslated')}</p>}
      </div>
    </div>
  );
}
