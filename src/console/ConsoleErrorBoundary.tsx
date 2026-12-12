import { TriangleAlert } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../shared/utils/cn';
import { BUTTON_PRIMARY } from '../ui/styles/controls';
import { ConsoleNotice } from './layout/ConsoleNotice';

function ConsoleCrash() {
  const { t } = useTranslation();
  return (
    <main className="mx-auto max-w-md px-4 pt-24">
      <ConsoleNotice icon={TriangleAlert} title={t('crash.title')} body={t('crash.body')}>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className={cn(BUTTON_PRIMARY, 'mt-5 min-h-12 px-6')}
        >
          {t('crash.reload')}
        </button>
      </ConsoleNotice>
    </main>
  );
}

/** Falha inesperada numa tela do console: explica e oferece recarregar, sem tela branca. */
export class ConsoleErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    // Só o nome do erro e a pilha de componentes: a mensagem pode trazer dado da tela (§10.3).
    console.error('[Console] Falha na tela', error.name, info.componentStack);
  }

  override render() {
    return this.state.failed ? <ConsoleCrash /> : this.props.children;
  }
}
