import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ListError } from '../../../../ui/components/ListState';
import type {
  PartnerAttentionItem,
  ListingStepId,
  PartnerFirstStep,
  PartnerHomeView,
  PartnerTodayItem,
} from '../../types/partnerHome';
import type { PartnerHomeCardId } from '../../types/partnerHomeCards';
import type { PartnerCardData } from '../../utils/partnerHomeCardData';
import { PartnerAttentionList } from './PartnerAttentionList';
import { PartnerHomeSkeleton } from './PartnerHomeSkeleton';
import { PartnerCardsEditor } from './PartnerCardsEditor';
import { PartnerListingGuideCard } from './PartnerListingGuideCard';
import { PartnerHomeCards } from './PartnerHomeCards';
import type { PartnerPanelTab } from './partnerPanelTabs';

export interface PartnerCardsState {
  /** Cartões do Início com dado no filtro atual. */
  visible: PartnerCardData[];
  /** Cartões com dado que podem ir para a galeria. */
  available: PartnerHomeCardId[];
  dataOf: (id: PartnerHomeCardId) => PartnerCardData | null;
  draft: PartnerHomeCardId[] | null;
  setDraft: (cards: PartnerHomeCardId[]) => void;
  startEditing: () => void;
  cancel: () => void;
  finish: () => void;
  saving: boolean;
  error: string | null;
}

/** Início: "Agora" e "Resolva agora" no topo e os cartões escolhidos abaixo (D27, seção 6.1). */
export function PartnerHomeTab({
  loading,
  error,
  onRetry,
  view,
  attention,
  cards,
  labelFor,
  onOpenAttention,
  onOpenTab,
  onOpenCoupons,
  onOpenStep,
  onOpenListingStep,
  agora,
  leadingCard,
  top,
}: {
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  view: PartnerHomeView | null;
  attention: PartnerAttentionItem[];
  cards: PartnerCardsState;
  labelFor: (item: PartnerTodayItem) => string | null;
  onOpenAttention: (item: PartnerAttentionItem) => void;
  onOpenTab: (tab: PartnerPanelTab) => void;
  /** Toque no cartão "Cupons". */
  onOpenCoupons?: () => void;
  /** Toque num passo de venda do guia (verificar, conta, oferta, horários, evento). */
  onOpenStep?: (step: PartnerFirstStep) => void;
  /** Toque num passo de "Para aparecer no guia" ou no publicar (D34). */
  onOpenListingStep?: (itemId: string, step: ListingStepId | 'publish', title: string) => void;
  /** Seção "Agora", acima de "Resolva agora": na hora do serviço é o que importa primeiro. */
  agora?: ReactNode;
  /** Cartão extra no começo da grade (visitas do mês na vitrine, S4). */
  leadingCard?: ReactNode;
  /** Acima de tudo: pedidos de "Sou o dono" (D35). */
  top?: ReactNode;
}) {
  const { t } = useTranslation();
  if (loading && !view) return <PartnerHomeSkeleton />;
  if (error && !view) return <ListError message={t('partnerPanel.home.error')} onRetry={onRetry} />;
  if (!view) return null;
  if (cards.draft) {
    return (
      <PartnerCardsEditor
        draft={cards.draft}
        dataOf={cards.dataOf}
        onDraftChange={cards.setDraft}
        available={cards.available}
        onFinish={cards.finish}
        saving={cards.saving}
        error={cards.error}
        labelFor={labelFor}
        manyEstablishments={view.establishments.length > 1}
      />
    );
  }
  return (
    <div className="space-y-7">
      {top}
      {agora}
      <PartnerAttentionList
        items={attention}
        onOpen={onOpenAttention}
        firstSteps={
          view.firstSteps && onOpenStep && onOpenListingStep ? (
            <PartnerListingGuideCard
              data={view.firstSteps}
              onOpenStep={onOpenStep}
              onOpenListingStep={(step, title) =>
                view.firstSteps && onOpenListingStep(view.firstSteps.listing.itemId, step, title)
              }
            />
          ) : null
        }
      />
      <PartnerHomeCards
        cards={cards.visible}
        manyEstablishments={view.establishments.length > 1}
        labelFor={labelFor}
        onOpenTab={onOpenTab}
        onOpenCoupons={onOpenCoupons}
        onCustomize={cards.startEditing}
        leading={leadingCard}
      />
    </div>
  );
}
