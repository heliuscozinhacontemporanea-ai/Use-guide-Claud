import { useTranslation } from 'react-i18next';
import { ErrorState } from '../../../../ui/components/ErrorState';
import { OfflineState } from '../../../../ui/components/OfflineState';

/** Um aviso só no lugar das seções, em vez de um por seção: erro com "Tentar novamente" ou sem internet. */
export function CatalogUnavailable({
  error,
  onRetry,
}: {
  /** Chave de tradução do erro; sem ela, é o "sem internet". */
  error: string | null;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="px-4">
      {error ? (
        <ErrorState message={t(error)} onRetry={onRetry} />
      ) : (
        <OfflineState message={t('explore.offline.waiting')} />
      )}
    </div>
  );
}
