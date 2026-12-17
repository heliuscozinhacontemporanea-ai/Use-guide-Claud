import { RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../shared/utils/cn';
import { reloadWithFreshHtml } from '../../ui/lazy/loadChunk';
import { BUTTON_SECONDARY } from '../../ui/styles/controls';

/**
 * Faixa da versão nova (D47): embaixo, no fluxo da tela, sem cobrir nada; o botão da página fica acima
 * dela. A região de aviso existe sempre, para o leitor de tela anunciar quando a faixa entra.
 */
export function ConsoleVersionBar({ visible }: { visible: boolean }) {
  const { t } = useTranslation();
  return (
    <div role="status" className="shrink-0">
      {visible && (
        <div className="border-t border-line bg-surface">
          <div className="mx-auto flex w-full max-w-md flex-wrap items-center gap-x-3 gap-y-2.5 px-4 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] md:px-6 lg:max-w-none lg:px-5 lg:pb-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-app text-info">
              <RefreshCw size={18} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-[1_1_150px]">
              <span className="block text-body font-semibold text-ink break-words">
                {t('versionBar.title')}
              </span>
              <span className="block text-meta text-ink-muted break-words">
                {t('versionBar.body')}
              </span>
            </span>
            <button
              type="button"
              onClick={reloadWithFreshHtml}
              className={cn(BUTTON_SECONDARY, 'ml-auto shrink-0 whitespace-nowrap text-body')}
            >
              {t('versionBar.update')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
