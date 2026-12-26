import { useTranslation } from 'react-i18next';
import { TextButton } from '../TextButton';

/** Sem a tabela de taxas não há preço completo: o app diz isso em vez de mostrar um valor menor. */
export function PriceUnavailable({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-3">
      <p className="text-control text-ink-muted">{t('checkout.price.unavailable')}</p>
      <TextButton tone="accent" onClick={onRetry}>
        {t('common.retry')}
      </TextButton>
    </div>
  );
}
