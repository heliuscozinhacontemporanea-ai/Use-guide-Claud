import type { PanelPlanSheets } from '../../hooks/usePanelPlanSheets';
import type { usePanelTour } from '../../hooks/usePanelTour';
import type { usePartnerPanelHome } from '../../hooks/usePartnerPanelHome';
import type { PartnerSegment } from '../../utils/partnerSegments';
import type { PartnerTodayItem } from '../../types/partnerHome';
import type { PartnerContentRecord } from '../../types/partnerContent';
import type { SubscriptionPlan } from '../../types/partner';
import type { PartnerPanelProps } from '../partnerPanelProps';
import { AddSegmentSheet } from './AddSegmentSheet';
import { EstablishmentFilterSheet } from './EstablishmentFilterSheet';
import { ListingPlanFlow } from './ListingPlanFlow';
import { PanelTourChooser } from './PanelTourChooser';
import { PartnerPanelTour } from './PartnerPanelTour';
import type { PartnerPanelTab } from './partnerPanelTabs';

/** Folhas e tour do painel, por cima das abas e das páginas. */
export function PartnerPanelSheets({
  home,
  items,
  plans,
  planSheets,
  segments,
  tabs,
  chapterLabel,
  tour,
  addSegmentOpen,
  onAddSegmentOpenChange,
  onNewListing,
  onTabChange,
  agenda,
  renders,
}: {
  home: ReturnType<typeof usePartnerPanelHome>;
  items: PartnerContentRecord[];
  plans: SubscriptionPlan[];
  planSheets: PanelPlanSheets;
  segments: PartnerSegment[];
  tabs: PartnerPanelTab[];
  chapterLabel: (tab: PartnerPanelTab) => string;
  tour: ReturnType<typeof usePanelTour>;
  addSegmentOpen: boolean;
  onAddSegmentOpenChange: (open: boolean) => void;
  onNewListing: (categories?: string[]) => void;
  onTabChange: (tab: PartnerPanelTab) => void;
  /** Horário ou sessão aberto pela agenda ou pela portaria de "Agora". */
  agenda: {
    item: PartnerTodayItem | null;
    gate: boolean;
    onClose: () => void;
    onChanged: () => void;
  };
  renders: Pick<
    PartnerPanelProps,
    'renderPlanSubscription' | 'renderCheckoutModal' | 'renderSlotSheet' | 'renderSessionSheet'
  >;
}) {
  const { checkout } = planSheets;
  const agendaSheet =
    agenda.item?.kind === 'slot' ? renders.renderSlotSheet : renders.renderSessionSheet;
  return (
    <>
      <AddSegmentSheet
        open={addSegmentOpen}
        onOpenChange={onAddSegmentOpenChange}
        segments={segments}
        onChoose={onNewListing}
      />

      <ListingPlanFlow
        items={items}
        plans={plans}
        verifying={planSheets.verifying}
        onVerifyingChange={planSheets.setVerifying}
        planListing={planSheets.planListing}
        onPlanListingChange={planSheets.setPlanListing}
        onClosedVerification={planSheets.bumpVerification}
        onClosedPlan={() => {
          if (checkout.open) checkout.onClose();
          checkout.bumpPlanVersion();
        }}
        onSelectPaidPlan={checkout.start}
        renderSubscription={renders.renderPlanSubscription}
        reloadKey={`${planSheets.planVersion}-${planSheets.verificationVersion}`}
        checkout={renders.renderCheckoutModal?.({
          isOpen: checkout.open,
          onClose: checkout.onClose,
          ...checkout.selection,
          onPaymentSuccess: checkout.onSuccess,
        })}
      />

      {agenda.item &&
        agendaSheet?.({
          item: agenda.item,
          gate: agenda.gate,
          onClose: agenda.onClose,
          onChanged: agenda.onChanged,
        })}

      <EstablishmentFilterSheet
        open={home.sheetOpen}
        onOpenChange={home.setSheetOpen}
        establishments={home.establishments}
        pendingById={home.pendingById}
        value={home.filter}
        onChange={home.setFilter}
        onCreate={() => onNewListing()}
      />

      {tour.open && (
        <PartnerPanelTour
          tabs={tabs}
          chapterLabel={chapterLabel}
          startChapter={tour.startChapter}
          onTabChange={onTabChange}
          onClose={tour.close}
        />
      )}
      <PanelTourChooser
        open={tour.chooserOpen}
        onOpenChange={tour.setChooserOpen}
        onStart={tour.replay}
        tabs={tabs}
        chapterLabel={chapterLabel}
      />
    </>
  );
}
