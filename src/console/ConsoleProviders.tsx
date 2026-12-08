import { MotionConfig } from 'motion/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Toaster } from 'sonner';
import { Z_INDEX } from '../shared/constants/zIndex';
import { ThemeProvider, useTheme } from '../shared/context/ThemeContext';
import { useUIStore } from '../shared/stores/useUIStore';
import { ConfirmDialog } from '../ui/components/ConfirmDialog';

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  const { t } = useTranslation();
  return (
    <Toaster
      containerAriaLabel={t('common.notificationsArea')}
      position="bottom-center"
      theme={resolvedTheme}
      closeButton
      richColors
      style={{ zIndex: Z_INDEX.toast }}
      toastOptions={{
        className: '!bg-surface !border !border-line !backdrop-blur-xl !text-ink !rounded-2xl',
      }}
    />
  );
}

/** Tema, movimento, avisos e confirmação do console; os mesmos do app (DESIGN.md §2, §9.1). */
export function ConsoleProviders({ children }: { children: ReactNode }) {
  const confirmDialog = useUIStore((state) => state.confirmDialog);
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        {children}
        <ConfirmDialog data={confirmDialog} />
        <ThemedToaster />
      </MotionConfig>
    </ThemeProvider>
  );
}
