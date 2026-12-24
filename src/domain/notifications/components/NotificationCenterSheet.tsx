import { PLATFORM_TIME_ZONE } from '../../../shared/utils/timeZones';
import { BellCheck, CheckCheck, Ellipsis, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../shared/utils/cn';
import { Dialog } from '../../../ui/components/Dialog';
import { DropdownMenu } from '../../../ui/components/DropdownMenu';
import { TextButton } from '../../../ui/components/TextButton';
import type { NotificationCenterItem } from '../types/notificationCategories';
import { NotificationSettingsPage } from './NotificationSettingsPage';

const TIME_ZONE = PLATFORM_TIME_ZONE;

function dayKey(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(date);
}

function relativeTime(date: Date, locale: string, now: Date): string {
  const minutes = Math.round((date.getTime() - now.getTime()) / 60_000);
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' });
  if (Math.abs(minutes) < 60) return format.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return format.format(hours, 'hour');
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    timeZone: TIME_ZONE,
  }).format(date);
}

interface NotificationCenterSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: NotificationCenterItem[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  onOpenItem: (item: NotificationCenterItem) => void;
  onMarkAllRead: () => void;
  /** Configurações › Notificações do parceiro mostra o aviso de vendas. */
  isPartner: boolean;
  now?: Date;
}

/**
 * Central de notificações de todas as contas (D25): filtro Não lidas/Tudo, Hoje e Anteriores; tocar
 * abre o lugar certo. Folha cheia com a barra da D33, como as outras listas em folha (DESIGN.md §8).
 */
export function NotificationCenterSheet({
  open,
  onOpenChange,
  items,
  loading,
  error,
  onRetry,
  onOpenItem,
  onMarkAllRead,
  isPartner,
  now = new Date(),
}: NotificationCenterSheetProps) {
  const { t, i18n } = useTranslation();
  const [filter, setFilter] = useState<'unread' | 'all'>('all');
  const [settingsOpen, setSettingsOpen] = useState(false);
  // A central reabre na lista, não na página de Configurações.
  useEffect(() => {
    if (!open) setSettingsOpen(false);
  }, [open]);
  const today = dayKey(now);
  const shown = filter === 'unread' ? items.filter((item) => !item.read) : items;
  const groups = [
    { key: 'today', items: shown.filter((item) => dayKey(item.createdAt) === today) },
    { key: 'earlier', items: shown.filter((item) => dayKey(item.createdAt) !== today) },
  ].filter((group) => group.items.length > 0);
  const hasUnread = items.some((item) => !item.read);

  return (
    <Dialog
      size="full"
      pages
      open={open}
      onOpenChange={onOpenChange}
      title={t('notify.center.title')}
    >
      <div className="relative flex items-center justify-center mb-4 min-h-11">
        {/* A margem dos lados guarda o lugar do botão "Mais": a 320 px os filtros o cobriam. */}
        <div className="flex flex-1 flex-wrap justify-center gap-2 px-[48px]">
          {(['unread', 'all'] as const).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className={cn(
                'press min-h-11 basis-20 grow max-w-28 px-2 rounded-full text-control font-semibold border focus-visible:ring-2 focus-visible:ring-teal-400/50',
                filter === key ? 'bg-ink text-app border-ink' : 'text-ink border-line'
              )}
            >
              {t(key === 'unread' ? 'notify.center.filterUnread' : 'notify.center.filterAll')}
            </button>
          ))}
        </div>
        <div className="absolute right-0 top-1/2 -translate-y-1/2">
          <DropdownMenu
            trigger={
              <button
                type="button"
                aria-label={t('notify.center.more')}
                className="press w-11 h-11 rounded-full flex items-center justify-center text-ink hover:bg-ink/[0.06] focus-visible:ring-2 focus-visible:ring-teal-400/50"
              >
                <Ellipsis size={20} aria-hidden="true" />
              </button>
            }
            items={[
              {
                label: t('notify.center.settings'),
                icon: <SlidersHorizontal size={18} aria-hidden="true" />,
                onClick: () => setSettingsOpen(true),
              },
              {
                label: t('notify.center.markAll'),
                icon: <CheckCheck size={18} aria-hidden="true" />,
                onClick: onMarkAllRead,
                disabled: !hasUnread,
              },
            ]}
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((row) => (
            <div
              key={row}
              className="h-[72px] rounded-card bg-ink/[0.04] animate-pulse motion-reduce:animate-none"
            />
          ))}
        </div>
      ) : error ? (
        <div className="flex items-center justify-between gap-2 py-6 text-meta text-ink-muted">
          <span role="alert">{t('notify.center.loadError')}</span>
          <TextButton tone="accent" onClick={onRetry}>
            {t('notify.retry')}
          </TextButton>
        </div>
      ) : groups.length === 0 ? (
        <div className="py-12 flex flex-col items-center text-center gap-1">
          <BellCheck size={28} className="mb-2 text-ink-muted" aria-hidden="true" />
          <p className="text-title font-semibold text-ink">
            {t(filter === 'unread' ? 'notify.center.upToDate' : 'notify.center.empty')}
          </p>
          <p className="text-body text-ink-muted">
            {t(filter === 'unread' ? 'notify.center.upToDateHint' : 'notify.center.emptyHint')}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <section key={group.key}>
              <h3 className="mb-2 text-caption font-bold text-ink">
                {t(`notify.center.${group.key}`)}
              </h3>
              <ul className="space-y-2">
                {group.items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onOpenItem(item)}
                      className="press w-full p-4 rounded-card bg-sheet-card border border-sheet-card-line flex items-start gap-3 text-left hover:bg-ink/[0.06] focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
                    >
                      <span className="flex-1 min-w-0 space-y-0.5">
                        <span
                          className={cn(
                            'block text-body text-ink break-words',
                            item.read ? 'font-medium' : 'font-semibold'
                          )}
                        >
                          {item.title}
                        </span>
                        <span className="block text-meta text-ink-muted break-words">
                          {item.body}
                        </span>
                      </span>
                      <span className="shrink-0 flex items-center gap-2 pt-0.5">
                        <span className="text-caption text-ink-muted tabular-nums">
                          {relativeTime(item.createdAt, i18n.language, now)}
                        </span>
                        {!item.read && (
                          <span className="w-2 h-2 rounded-full bg-accent">
                            <span className="sr-only">{t('notify.center.unread')}</span>
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <NotificationSettingsPage
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        isPartner={isPartner}
      />
    </Dialog>
  );
}
