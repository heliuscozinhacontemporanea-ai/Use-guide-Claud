import { ShieldAlert } from 'lucide-react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useLocalizedRouting } from '../../../shared/hooks/useLocalizedRouting';
import { MessagePage } from '../../../ui/components/MessagePage';
import { PanelTimeZoneProvider } from '../hooks/panelTimeZone';
import { usePanelEventEditor } from '../hooks/usePanelEventEditor';
import { type PanelPage, usePanelNavigation } from '../hooks/usePanelNavigation';
import { usePanelOfferPages } from '../hooks/usePanelOfferPages';
import { usePanelOpenTarget } from '../hooks/usePanelOpenTarget';
import { usePanelPlanSheets } from '../hooks/usePanelPlanSheets';
import { usePanelTour } from '../hooks/usePanelTour';
import { usePartnerPanelActions } from '../hooks/usePartnerPanelActions';
import { usePartnerPanelHome } from '../hooks/usePartnerPanelHome';
import { usePartnerSegments } from '../hooks/usePartnerSegments';
import type { PartnerTodayItem } from '../types/partnerHome';
import { startingHomeCards } from '../utils/partnerSegments';
import { PartnerEventEditor } from './PartnerEventEditor';
import type { PartnerPanelProps } from './partnerPanelProps';

export type { AgendaSheetProps, PartnerPanelProps } from './partnerPanelProps';

import type { CatalogSegment } from './panel/PartnerCatalogTab';
import type { OpenPartnerSale } from './panel/PartnerEarningsTab';
import {
  PartnerPanelPageContent,
  type PartnerPanelPageContext,
  partnerPanelPageAction,
  partnerPanelPageTitle,
} from './panel/PartnerPanelPageContent';
import { PartnerPanelFrame } from './panel/PartnerPanelFrame';
import { PartnerPanelRoot } from './panel/PartnerPanelRoot';
import { PartnerPanelSheets } from './panel/PartnerPanelSheets';
import { PartnerPanelStack } from './panel/PartnerPanelStack';
import type { PartnerPanelTab } from './panel/partnerPanelTabs';

export function PartnerPanel({
  profile,
  subscriptionPlans,
  renderReports,
  renderCheckoutModal,
  renderEventTicketingManager,
  renderLotNets,
  renderEventSessionsField,
  renderPlanSubscription,
  renderCatalog,
  onPlanPurchased,
  renderEarnings,
  renderAccountView,
  renderSlotSheet,
  renderSessionSheet,
  renderAgora,
  renderHomeTop,
  renderEventAccountCard,
  renderNotificationsHint,
  renderCoupons,
  renderGateStaff,
  openAt,
  onOpenAtDone,
  onOpenSale,
}: PartnerPanelProps) {
  const { goTo } = useLocalizedRouting();
  const { t } = useTranslation();
  const home = usePartnerPanelHome();
  const nav = usePanelNavigation();
  // Salvar do passo do guia aberto (D34): a página entrega, a barra chama.
  const listingSave = React.useRef<(() => void) | null>(null);
  const { panelTab, setPanelTab } = nav;
  const [catalogSegment, setCatalogSegment] = React.useState<CatalogSegment>('places');
  const [agendaItem, setAgendaItem] = React.useState<PartnerTodayItem | null>(null);
  const [agendaGate, setAgendaGate] = React.useState(false);
  const [agendaVersion, setAgendaVersion] = React.useState(0);
  const [agendaFocus, setAgendaFocus] = React.useState<{ date: string } | null>(null);
  const tour = usePanelTour({
    tour: home.data?.tour,
    tab: panelTab,
    editing: home.cards.editing,
    onTabChange: nav.openTab,
  });
  const planSheets = usePanelPlanSheets(onPlanPurchased);
  const { verificationVersion, planVersion, setPlanListing } = planSheets;
  const agendaChanged = () => {
    setAgendaVersion((version) => version + 1);
    void home.reload();
  };

  const {
    user,
    userLoading,
    partnerProfile,
    profileStatus,
    setActiveTab,
    isEditing,
    setIsEditing,
    isLoading,
    isUploading,
    showDeleteConfirm,
    setShowDeleteConfirm,
    dataLoading,
    itemsList,
    eventsList,
    handleDeleteEvent,
    handleToggleActive,
    handleImageUpload,
    handleSaveEvent,
  } = usePartnerPanelActions(profile);
  const segments = usePartnerSegments(itemsList, eventsList, {
    uid: user?.uid,
    ready: Boolean(user?.uid) && !dataLoading,
  });
  const catalogPart = segments.catalogParts.includes(catalogSegment)
    ? catalogSegment
    : (segments.catalogParts[0] ?? 'places');
  // Aba guardada que não existe nos segmentos (ex.: Agenda num restaurante) volta ao Início.
  React.useEffect(() => {
    if (!segments.tabs.includes(panelTab)) setPanelTab('home');
  }, [segments.tabs, panelTab, setPanelTab]);
  // O dia pedido por um aviso vale até sair da Agenda; ao voltar, ela abre em hoje.
  React.useEffect(() => {
    if (panelTab !== 'agenda') setAgendaFocus(null);
  }, [panelTab]);

  // Início por segmento (S4): só os cartões que fazem sentido para o que o parceiro faz.
  const homeCards = React.useMemo(() => {
    const allowed = segments.homeCards;
    if (!allowed) return home.cards;
    const ids = startingHomeCards(segments.segments, home.cards.cards).filter((id) =>
      allowed.includes(id)
    );
    return {
      ...home.cards,
      visible: ids
        .map(home.cards.dataOf)
        .filter((card): card is NonNullable<typeof card> => card !== null),
      available: home.cards.available.filter((id) => allowed.includes(id)),
      // "Personalizar início" parte do que está na tela.
      startEditing: () => home.cards.setDraft(ids),
    };
  }, [home.cards, segments.homeCards, segments.segments]);
  // Vitrine (sem venda pelo app): visitas do mês do estabelecimento em vista, como no print aprovado.
  const shownPlace =
    itemsList.find((entry) => entry.id === home.filter) ??
    (itemsList.length === 1 ? itemsList[0] : undefined);
  const visitsCard =
    !segments.tabs.includes('earnings') && shownPlace
      ? renderCatalog?.renderVisits?.(shownPlace.id, () =>
          setPlanListing({ id: shownPlace.id, name: shownPlace.name })
        )
      : undefined;
  // Informar a chave Pix resolve a pendência do Início: ao fechar a venda, ele busca de novo.
  const openSale: OpenPartnerSale = (sale, onClosed) =>
    onOpenSale?.(sale, () => {
      void home.reload();
      onClosed?.();
    });
  const chapterLabel = (tab: PartnerPanelTab) =>
    tab === 'catalog' && segments.catalogLabel !== 'catalog'
      ? t(`partnerPanel.catalogTab.${segments.catalogLabel}`)
      : t(`partnerTour.chapters.${tab}`);

  const [addSegmentOpen, setAddSegmentOpen] = React.useState(false);
  const offerPages = usePanelOfferPages(nav, renderCatalog, () => void home.reload());
  const eventEditor = usePanelEventEditor({
    nav,
    isEditing,
    setIsEditing,
    setShowDeleteConfirm,
    isLoading,
    handleSaveEvent,
    handleDeleteEvent,
  });
  const { eventsVersion } = eventEditor;
  usePanelOpenTarget({
    target: openAt,
    ready: segments.known && !dataLoading && Boolean(user),
    hasAgenda: segments.tabs.includes('agenda'),
    onDone: onOpenAtDone,
    // O resumo da véspera soma os estabelecimentos: a Agenda abre em "Todos".
    openAgenda: (date) => {
      home.setFilter(null);
      setAgendaFocus({ date });
      nav.openTab('agenda');
    },
    openItem: (item, gate) => {
      setAgendaGate(gate);
      setAgendaItem(item);
    },
    openOfferBookings: (offerId) =>
      offerPages.pageContext.onOpenOfferPage({
        kind: 'bookings',
        offerId,
        title: t('bookings.partner.viewBookings'),
      }),
    openSale: (sale) => {
      if (segments.tabs.includes('earnings')) nav.openTab('earnings');
      openSale(sale);
    },
    openAccount: (key) => {
      if (segments.tabs.includes('earnings')) nav.openTab('earnings');
      nav.openAccount({ key, title: t('partnerPanel.more.account') });
    },
  });

  if (userLoading || profileStatus === 'loading') {
    return <PartnerPanelFrame uid={user?.uid} onBack={() => goTo('explore')} />;
  }

  if (!user || profileStatus === 'empty') {
    return (
      <MessagePage
        icon={ShieldAlert}
        title={t('pages.partnerAreaTitle')}
        description={t('pages.partnerProfileNotFound')}
        actionLabel={t('pages.backHome')}
        onAction={() => goTo('explore')}
      />
    );
  }

  const newEvent = () => eventEditor.openNew(user.uid);
  const openNewListing = (categories?: string[]) => nav.openNewListing(categories);
  const isListingPage = (itemId: string) => (page: PanelPage) =>
    ((page.view === 'listing-editor' || page.view === 'listing-step') && page.itemId === itemId) ||
    (page.view === 'place' && page.id === itemId);

  const pageContext: PartnerPanelPageContext = {
    items: itemsList,
    events: eventsList,
    establishments: home.establishments,
    eventReloadKey: agendaVersion,
    eventsVersion,
    verificationVersion,
    planVersion,
    catalogRenders: offerPages.catalogRenders,
    earningsRenders: renderEarnings ?? {},
    renderReportsProfile: (itemId) =>
      renderReports?.({
        items: itemsList,
        events: eventsList,
        unansweredReviews: Object.fromEntries(
          home.establishments.map((entry) => [entry.id, entry.unansweredReviews])
        ),
        itemId,
        onOpenItem: nav.openReport,
      }),
    onOpenSession: setAgendaItem,
    onEditItem: nav.openListingEditor,
    onEditEvent: (item, hasSales) =>
      eventEditor.openEditor(
        { ...item, images: item.images || (item.image ? [item.image] : []) },
        hasSales
      ),
    onOpenPlan: (listing) => setPlanListing({ id: listing.id, name: listing.name }),
    onVerify: (item) =>
      planSheets.setVerifying({ id: item.id, name: item.name, category: item.category }),
    onToggleActive: handleToggleActive,
    onOpenReportsProfile: nav.openReportsProfile,
    onOpenAccount: nav.openAccount,
    onOpenCoupons: renderCoupons ? nav.openCoupons : undefined,
    onOpenEarnings: segments.tabs.includes('earnings') ? () => nav.openTab('earnings') : undefined,
    listingSteps: home.data?.firstSteps?.listing.steps ?? [],
    registerListingSave: (save) => {
      listingSave.current = save;
    },
    onListingDone: () => {
      void home.reload();
      nav.pages.back();
    },
    onOpenListingBlock: (itemId, block, title) =>
      nav.openListingStep(itemId, block, title, 'editor'),
    onListingDeleted: (itemId) => {
      void home.reload();
      nav.closeTop(isListingPage(itemId));
    },
    // O rascunho novo segue pelo guia do Início (escolhas da F2).
    onListingCreated: () => {
      void home.reload();
      nav.openTab('home');
    },
    ...offerPages.pageContext,
    renderEventEditor: (section) =>
      eventEditor.item ? (
        <PartnerEventEditor
          item={eventEditor.item}
          onChange={setIsEditing}
          section={section}
          onOpenSection={nav.openEventSection}
          isUploading={isUploading}
          onImageUpload={handleImageUpload}
          businesses={partnerProfile?.businesses}
          establishments={itemsList}
          sessionsLoadState={eventEditor.sessionsLoadState}
          lockedSessionIds={eventEditor.lockedSessionIds}
          renderSessionsField={renderEventSessionsField}
          renderEventTicketingManager={renderEventTicketingManager}
          renderLotNets={renderLotNets}
          renderAccountCard={renderEventAccountCard}
          hasSales={eventEditor.hasSales}
          showDeleteConfirm={showDeleteConfirm}
          onRequestDelete={setShowDeleteConfirm}
          onConfirmDelete={eventEditor.remove}
        />
      ) : null,
    renderAccountView,
    renderCoupons,
    renderGateStaff,
  };

  return (
    <PanelTimeZoneProvider timeZone={home.timeZone} establishments={home.establishments}>
      <PartnerPanelStack
        stack={nav.pages}
        root={
          <PartnerPanelRoot
            home={home}
            homeCards={homeCards}
            nav={nav}
            segments={segments}
            offerPages={offerPages}
            items={itemsList}
            itemsLoading={dataLoading}
            catalogPart={catalogPart}
            eventsVersion={eventsVersion}
            agendaVersion={agendaVersion}
            agendaFocus={agendaFocus}
            visitsCard={visitsCard}
            renders={{
              renderCoupons,
              renderHomeTop,
              renderAgora,
              renderEarnings,
              renderAccountView,
              renderGateStaff,
              renderNotificationsHint,
            }}
            onBack={() => goTo('explore')}
            onVerify={planSheets.setVerifying}
            onNewEvent={newEvent}
            onNewListing={openNewListing}
            onCatalogSegmentChange={(segment) => {
              setCatalogSegment(segment);
              setActiveTab(segment === 'events' ? 'events' : 'items');
            }}
            onOpenEstablishments={() => {
              setCatalogSegment('places');
              setActiveTab('items');
              setPanelTab('catalog');
            }}
            onOpenAgendaItem={setAgendaItem}
            onOpenGate={(item) => {
              setAgendaGate(true);
              setAgendaItem(item);
            }}
            onAgendaChanged={agendaChanged}
            onAddSegment={() => setAddSegmentOpen(true)}
            onOpenSale={openSale}
            onReplayTour={() => tour.setChooserOpen(true)}
          />
        }
        // Páginas por cima do painel (D33): barra fixa, mola e voltar arrastando.
        renderPage={(page) => ({
          title: partnerPanelPageTitle(page, t, segments.couponsLabel),
          content: <PartnerPanelPageContent page={page} context={pageContext} />,
          action: partnerPanelPageAction(page, t, {
            saveListing: () => listingSave.current?.(),
            saveOffer: offerPages.save,
            saveEvent: () => void eventEditor.save(),
            savingEvent: isLoading,
          }),
        })}
      />

      <PartnerPanelSheets
        home={home}
        items={itemsList}
        plans={subscriptionPlans ?? []}
        planSheets={planSheets}
        segments={segments.segments}
        tabs={segments.tabs}
        chapterLabel={chapterLabel}
        tour={tour}
        addSegmentOpen={addSegmentOpen}
        onAddSegmentOpenChange={setAddSegmentOpen}
        onNewListing={openNewListing}
        onTabChange={nav.openTab}
        agenda={{
          item: agendaItem,
          gate: agendaGate,
          onClose: () => {
            setAgendaItem(null);
            setAgendaGate(false);
          },
          onChanged: agendaChanged,
        }}
        renders={{
          renderPlanSubscription,
          renderCheckoutModal,
          renderSlotSheet,
          renderSessionSheet,
        }}
      />
    </PanelTimeZoneProvider>
  );
}
