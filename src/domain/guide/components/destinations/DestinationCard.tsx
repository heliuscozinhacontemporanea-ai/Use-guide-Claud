import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import type { Destination } from '../../data/destinations';

const SIZES = {
  /** Carrossel "Destinos" da Explorar. */
  rail: { box: 'w-[150px] aspect-[3/4]', name: 'text-title', line: 'text-caption line-clamp-2' },
  /** Lista "Ver todos" (D37): largura toda. */
  wide: { box: 'w-full aspect-[16/10]', name: 'text-heading font-display', line: 'text-meta' },
} as const;

/** Cartão de um destino: foto do lugar com o nome e uma linha por cima. */
export function DestinationCard({
  destination,
  photo,
  size,
  eager,
  onOpen,
}: {
  destination: Destination;
  photo: string;
  size: keyof typeof SIZES;
  eager: boolean;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const style = SIZES[size];
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        'press relative block overflow-hidden rounded-card bg-ink/[0.06] text-left select-none [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none',
        style.box
      )}
    >
      <img
        src={photo}
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
      />
      {/* Degradê sob o texto (2026-11-30): escuro embaixo e sumindo para cima, sem a faixa reta que
          aparecia nas fotos claras. Do nome para baixo fica em 65% ou mais, ≥ 4,5:1 em qualquer foto. */}
      <span className="absolute inset-x-0 bottom-0 px-3 pt-12 pb-2.5 bg-gradient-to-t from-black/80 via-black/65 via-60% to-transparent">
        <span className={cn('block font-semibold text-on-fill', style.name)}>
          {destination.name}
        </span>
        <span className={cn('block text-on-fill/85', style.line)}>
          {t(`explore.destinations.${destination.textKey}.tagline`)}
        </span>
      </span>
    </button>
  );
}
