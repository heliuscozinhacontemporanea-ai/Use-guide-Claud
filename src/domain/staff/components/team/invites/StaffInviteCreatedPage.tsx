import { Copy, Link, TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { formatBusinessDate } from '../../../../../shared/utils/businessDateTime';
import { cn } from '../../../../../shared/utils/cn';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../../../../../ui/styles/controls';
import { ConsoleNote } from '../../../../../ui/console/ConsoleNote';
import { ConsoleScreen } from '../../../../../ui/console/ConsoleScreen';
import { staffConsolePages } from '../staffConsolePages';

/**
 * EQ10b: o link aparece só aqui, uma vez, para copiar; o servidor guarda só o HMAC do token. Sair da
 * página perde o link (fica só na memória da página).
 */
export function StaffInviteCreatedPage({
  email,
  expiresAt,
  link,
}: {
  email: string;
  expiresAt: string;
  link: string;
}) {
  const { t, i18n } = useTranslation();
  const until = formatBusinessDate(expiresAt, i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success(t('inviteCreated.copied'));
    } catch {
      // Sem permissão de área de transferência: o link continua na tela, selecionável.
      toast.error(t('errors.INTERNAL_ERROR'));
    }
  };
  return (
    <ConsoleScreen
      footer={
        <button
          type="button"
          onClick={() => staffConsolePages.back()}
          className={cn(BUTTON_SECONDARY, 'w-full min-h-[52px] text-base')}
        >
          {t('inviteCreated.done')}
        </button>
      }
    >
      <div className="pt-3 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-card border border-line bg-surface text-ink">
          <Link size={26} aria-hidden="true" />
        </span>
        <h2 className="mt-3.5 font-display text-heading font-bold text-ink break-words">
          {t('inviteCreated.heading', { email })}
        </h2>
        <p className="mt-1.5 text-meta text-ink-muted break-words">
          {t('inviteCreated.body', { when: until })}
        </p>
      </div>
      <p
        aria-label={t('inviteCreated.title')}
        className="mt-4 rounded-control border border-line bg-surface px-3.5 py-3 text-caption text-ink break-all select-all"
      >
        {link}
      </p>
      <button
        type="button"
        onClick={() => void copy()}
        className={cn(
          BUTTON_PRIMARY,
          'mt-2.5 w-full min-h-[52px] text-base inline-flex items-center justify-center gap-2'
        )}
      >
        <Copy size={18} aria-hidden="true" />
        {t('inviteCreated.copy')}
      </button>
      <div className="mt-4">
        <ConsoleNote icon={TriangleAlert} tone="warn">
          {t('inviteCreated.warn')}
        </ConsoleNote>
      </div>
    </ConsoleScreen>
  );
}
