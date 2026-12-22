import { AlertTriangle } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { MessagePage } from '../ui/components/MessagePage';

function AppCrash() {
  const { t } = useTranslation();
  return (
    <main role="alert" className="min-h-dvh bg-app">
      <MessagePage
        icon={AlertTriangle}
        tone="warn"
        title={t('pages.crashTitle')}
        description={t('pages.crashDescription')}
        actionLabel={t('pages.crashReload')}
        onAction={() => window.location.reload()}
      />
    </main>
  );
}

/** Falha inesperada numa tela do app: explica e oferece recarregar, sem tela branca. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    // Só o nome do erro e a pilha de componentes: a mensagem pode trazer dado da tela (§10.3).
    console.error('[ErrorBoundary] Falha na tela', error.name, info.componentStack);
  }

  override render() {
    return this.state.failed ? <AppCrash /> : this.props.children;
  }
}
