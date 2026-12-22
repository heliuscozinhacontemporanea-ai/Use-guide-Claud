import { useTranslation } from 'react-i18next';
import { ListEmpty } from '../../../ui/components/ListState';
import { VerifiedBadge } from '../../../ui/components/VerifiedBadge';
import type { GuideItem } from '../../guide';
import type { ReportEntity } from '../types/report';
import { EntityReport } from './reports/EntityReport';
import { ReportsEntityPicker } from './reports/ReportsEntityPicker';

interface ReportsViewProps {
  items: GuideItem[];
  events: GuideItem[];
  /** Avaliações sem resposta por item, contadas no servidor (a lista carrega só as recentes). */
  unansweredByItem?: Record<string, number>;
  /** Item da página aberta; sem ele, a tela é a lista para escolher. */
  itemId?: string | null;
  /** Abre o relatório do item como página própria, com o nome na barra (DESIGN.md P19). */
  onOpenItem: (item: { id: string; name: string }) => void;
}

function toEntity(item: GuideItem, type: ReportEntity['type']): ReportEntity {
  return {
    id: item.id,
    type,
    name: item.name,
    image: item.image,
    location: item.location,
    isVerified: item.isVerified,
    isVerificationSuspended: item.isVerificationSuspended,
  };
}

export function ReportsView({
  items,
  events,
  unansweredByItem,
  itemId,
  onOpenItem,
}: ReportsViewProps) {
  const { t } = useTranslation();
  const entities = [
    ...items.map((item) => toEntity(item, 'items')),
    ...events.map((event) => toEntity(event, 'events')),
  ];

  const open = itemId ? entities.find((entity) => entity.id === itemId) : undefined;
  if (open) return <EntityReport entity={open} pendingTotal={unansweredByItem?.[open.id]} />;

  const [only, ...others] = entities;
  if (!only) return <ListEmpty message={t('insights.reports.empty')} />;
  if (others.length > 0) return <ReportsEntityPicker entities={entities} onSelect={onOpenItem} />;

  // Com um item só não há o que escolher: o relatório abre direto e o nome vai no conteúdo.
  return (
    <div className="space-y-6">
      <h2 className="text-heading font-display font-bold text-ink flex items-center gap-1.5">
        <span className="min-w-0 break-words">{only.name}</span>
        {only.type === 'items' && only.isVerified && !only.isVerificationSuspended && (
          <VerifiedBadge size="md" className="shrink-0" />
        )}
      </h2>
      <EntityReport entity={only} pendingTotal={unansweredByItem?.[only.id]} />
    </div>
  );
}
