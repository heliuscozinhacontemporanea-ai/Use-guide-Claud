import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { usePanelNavigation } from '../../hooks/usePanelNavigation';
import type { usePanelOfferPages } from '../../hooks/usePanelOfferPages';
import type { usePartnerPanelHome } from '../../hooks/usePartnerPanelHome';
import type { usePartnerSegments } from '../../hooks/usePartnerSegments';
import type { PartnerContentRecord } from '../../types/partnerContent';
import type { PartnerTodayItem } from '../../types/partnerHome';
import { openGuideStep } from '../../utils/openGuideStep';
import { belongs } from '../../utils/partnerHomeFilter';
import type { PartnerPanelProps } from '../partnerPanelProps';
import type { VerificationListingOption } from '../verification/verificationListingOption';
import { PartnerAgendaTab } from './PartnerAgendaTab';
import { PartnerAgoraSection } from './PartnerAgoraSection';
import { ATTENTION_TAB } from './PartnerAttentionList';
import { PartnerCatalogSection } from './PartnerCatalogSection';
import type { CatalogSegment } from './PartnerCatalogTab';
import { type OpenPartnerSale, PartnerEarningsTab } from './PartnerEarningsTab';
import { PartnerHomeTab } from './PartnerHomeTab';
import { PartnerMoreSection } from './PartnerMoreSection';
import { PANEL_ROOT_CLASS, PANEL_STACK_CLASS } from './panelLayout';
import { PartnerPanelTop } from './PartnerPanelTop';

type PanelHome = ReturnType<typeof usePartnerPanelHome>;

/** A tela de base do painel: o topo com as abas e o conteúdo da aba aberta. */
export function PartnerPanelRoot({
  home,
  homeCards,
  nav,
  segments,
  offerPages,
  items,
  itemsLoading,
  catalogPart,
  eventsVersion,
  agendaVersion,
  agendaFocus,
  visitsCard,
  renders,
  onBack,
  onVerify,
  onNewEvent,
  onNewListing,
  onCatalogSegmentChange,
  onOpenEstablishments,
  onOpenAgendaItem,
  onOpenGate,
  onAgendaChanged,
  onAddSegment,
  onOpenSale,
  onReplayTour,
}: {
  home: PanelHome;
  /** Cartões do Início já filtrados pelos segmentos do parceiro (S4). */
  homeCards: PanelHome['cards'];
  nav: ReturnType<typeof usePanelNavigation>;
  segments: ReturnType<typeof usePartnerSegments>;
  offerPages: ReturnType<typeof usePanelOfferPages>;
  items: PartnerContentRecord[];
  itemsLoading: boolean;
  catalogPart: CatalogSegment;
  eventsVersion: number;
  agendaVersion: number;
  /** Dia que um aviso pediu para abrir na Agenda (D41). */
  agendaFocus: { date: string } | null;
  visitsCard?: ReactNode;
  renders: Pick<
    PartnerPanelProps,
    | 'renderCoupons'
    | 'renderHomeTop'
    | 'renderAgora'
    | 'renderEarnings'
    | 'renderAccountView'
    | 'renderGateStaff'
    | 'renderNotificationsHint'
  >;
  onBack: () => void;
  onVerify: (listing: VerificationListingOption) => void;
  onNewEvent: () => void;
  onNewListing: (categories?: string[]) => void;
  onCatalogSegmentChange: (segment: CatalogSegment) => void;
  onOpenEstablishments: () => void;
  onOpenAgendaItem: (item: PartnerTodayItem) => void;
  onOpenGate: (item: PartnerTodayItem) => void;
  onAgendaChanged: () => void;
  onAddSegment: () => void;
  onOpenSale: OpenPartnerSale;
  onReplayTour: () => void;
}) {
  const { t } = useTranslation();
  const { panelTab, setPanelTab } = nav;
  const { renderCoupons, renderAgora } = renders;
  const hasEvents = segments.segments.length === 0 || segments.segments.includes('events');
  return (
    <div className={PANEL_ROOT_CLASS}>
      <div className={PANEL_STACK_CLASS}>
        <PartnerPanelTop
          home={home}
          tab={panelTab}
          onTabChange={nav.openTab}
          onBack={onBack}
          tabs={segments.known ? segments.tabs : null}
          catalogLabel={segments.catalogLabel}
        />

        {panelTab === 'home' ? (
          <PartnerHomeTab
            loading={home.loading}
            error={home.error}
            onRetry={() => void home.reload()}
            view={home.data}
            attention={home.attention}
            cards={homeCards}
            leadingCard={visitsCard}
            labelFor={home.labelFor}
            onOpenAttention={(item) => {
              if (item.sale) {
                onOpenSale(item.sale);
              } else if (item.kind === 'account_due' || item.kind === 'deposit_refused') {
                nav.openAccount({
                  key: item.refId,
                  title: item.title ?? t('partnerPanel.more.account'),
                });
              } else {
                setPanelTab(ATTENTION_TAB[item.kind]);
              }
            }}
            onOpenListingStep={nav.openListingStep}
            onOpenStep={(step) =>
              openGuideStep(step, {
                items,
                verify: onVerify,
                openAccounts: nav.openAccounts,
                openPlace: nav.openPlace,
                openNewOffer: offerPages.openNew,
                openSlots: offerPages.openSlots,
                newEvent: onNewEvent,
              })
            }
            onOpenTab={setPanelTab}
            onOpenCoupons={renderCoupons ? () => nav.openCoupons('home') : undefined}
            top={renders.renderHomeTop?.()}
            agora={
              renderAgora && (
                <PartnerAgoraSection
                  items={home.agora}
                  nameOf={home.placeName}
                  renders={renderAgora}
                  version={agendaVersion}
                  onOpenGate={onOpenGate}
                  onChanged={onAgendaChanged}
                />
              )
            }
          />
        ) : panelTab === 'agenda' ? (
          <PartnerAgendaTab
            visible={(item) => belongs(item.establishmentIds, home.filter)}
            labelFor={home.labelFor}
            onOpenItem={onOpenAgendaItem}
            reloadKey={agendaVersion}
            timeZone={home.timeZone}
            focus={agendaFocus}
          />
        ) : panelTab === 'catalog' ? (
          <PartnerCatalogSection
            segment={catalogPart}
            parts={segments.catalogParts}
            offersLabel={segments.offersLabel}
            title={
              segments.catalogLabel === 'catalog'
                ? undefined
                : t(`partnerPanel.catalogTab.${segments.catalogLabel}`)
            }
            onSegmentChange={onCatalogSegmentChange}
            onOpenPlace={nav.openPlace}
            onOpenEvent={nav.openEvent}
            items={items}
            loading={itemsLoading}
            filter={home.filter}
            establishments={home.establishments}
            eventsVersion={eventsVersion}
            onCreateItem={() => onNewListing()}
            onCreateEvent={onNewEvent}
            renders={offerPages.catalogRenders}
            onOpenCoupons={renderCoupons ? nav.openCoupons : undefined}
          />
        ) : panelTab === 'earnings' ? (
          <PartnerEarningsTab
            renders={renders.renderEarnings ?? {}}
            onOpenReports={nav.openReports}
            onOpenAccounts={nav.openAccounts}
            onOpenSale={onOpenSale}
          />
        ) : (
          <PartnerMoreSection
            showProducer={hasEvents}
            showGateStaff={hasEvents || segments.segments.includes('attraction')}
            sells={segments.tabs.includes('earnings')}
            onAddSegment={onAddSegment}
            couponsSegment={segments.couponsLabel}
            onOpenPage={nav.openMorePage}
            summary={home.data?.summary ?? null}
            withoutPlan={home.data?.plans.filter((plan) => !plan.until).length ?? 0}
            onOpenProducer={() => {
              const producer = items.find((item) => item.category === 'producer');
              if (producer) nav.openListingEditor(producer);
              else onNewListing(['producer']);
            }}
            onOpenEstablishments={onOpenEstablishments}
            onOpenEarnings={() => setPanelTab('earnings')}
            hasAccountViews={Boolean(renders.renderAccountView)}
            hasCoupons={Boolean(renderCoupons)}
            hasGateStaff={Boolean(renders.renderGateStaff)}
            onReplayTour={onReplayTour}
            notificationsHint={renders.renderNotificationsHint?.()}
          />
        )}
      </div>
    </div>
  );
}
