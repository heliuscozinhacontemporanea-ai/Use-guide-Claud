import { WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/**
 * Sem internet e nada carregado para mostrar (DESIGN.md §8). Não tem botão: a tela volta sozinha
 * quando a conexão voltar.
 */
export function OfflineState({ message }: { message: string }) {
  const { t } = useTranslation();
  return (
    <div
      role="status"
      className="glassmorphism rounded-card p-6 flex flex-col items-center text-center gap-2"
    >
      <WifiOff size={28} className="text-ink-muted" aria-hidden="true" />
      <p className="text-body font-semibold text-ink">{t('common.offline')}</p>
      <p className="text-body text-ink-muted">{message}</p>
    </div>
  );
}

/** Sem internet, com o que já foi carregado na tela: avisa que pode estar desatualizado. */
export function OfflineNotice({ message }: { message: string }) {
  return (
    <p
      role="status"
      className="flex items-center gap-2 px-3 py-2 rounded-control bg-surface border border-line text-meta text-ink-muted"
    >
      <WifiOff size={16} className="shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}
