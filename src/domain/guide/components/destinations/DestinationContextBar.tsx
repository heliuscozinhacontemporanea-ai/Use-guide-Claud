import { Check, ChevronDown, MapPin } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { Dialog } from '../../../../ui/components/Dialog';
import { DESTINATIONS, destinationBySlug } from '../../data/destinations';
import { useDestinationContextStore } from '../../stores/destinationContextStore';

/**
 * Destino atual das abas, que dá para trocar, e quantas opções há (D37 item 8, prancha d12-c). Sem
 * `count` (nada chegou ainda, erro ou sem internet), o número não aparece: "Nenhuma opção" seria falso.
 */
export function DestinationContextBar({ count }: { count?: number }) {
  const { t } = useTranslation();
  const slug = useDestinationContextStore((state) => state.slug);
  const setSlug = useDestinationContextStore((state) => state.setSlug);
  const [open, setOpen] = useState(false);
  const current = destinationBySlug(slug);
  const options: Array<{ slug: string | null; label: string }> = [
    { slug: null, label: t('explore.context.all') },
    ...DESTINATIONS.map((destination) => ({ slug: destination.slug, label: destination.name })),
  ];

  // O nome do destino não quebra nem é cortado (§12.3); sem espaço, o número de opções desce.
  return (
    <div className="px-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="press inline-flex items-center gap-1.5 min-h-11 px-3 whitespace-nowrap rounded-full border border-line bg-surface text-control font-semibold text-ink focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
      >
        <MapPin size={16} aria-hidden="true" />
        {current?.name ?? t('explore.context.all')}
        <ChevronDown size={16} className="text-ink-muted" aria-hidden="true" />
      </button>
      {count !== undefined && (
        <span className="ml-auto text-meta text-ink-muted tabular-nums whitespace-nowrap">
          {t('explore.context.options', { count })}
        </span>
      )}
      <Dialog size="full" open={open} onOpenChange={setOpen} title={t('explore.context.choose')}>
        <ul className="space-y-2">
          {options.map((option) => {
            const selected = option.slug === (current?.slug ?? null);
            return (
              <li key={option.slug ?? 'all'}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setSlug(option.slug);
                    setOpen(false);
                  }}
                  className={cn(
                    'press w-full min-h-14 px-4 rounded-card border flex items-center justify-between text-left text-body font-semibold focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none',
                    selected
                      ? 'border-accent-line bg-accent-soft text-accent'
                      : 'border-line bg-sheet-card text-ink'
                  )}
                >
                  {option.label}
                  {selected && <Check size={20} aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      </Dialog>
    </div>
  );
}
