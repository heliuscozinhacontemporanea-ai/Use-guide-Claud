import { useClaimStore } from '../stores/claimStore';
import { LogIn, ShieldAlert } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { getActiveSubscriptionPlansUseCase } from '../../domain/admin';
import { UserRole } from '../../domain/auth';
import {
  EntryOfflineKeys,
  EstablishmentCodeSheet,
  isBookableCategory,
  ListingOffersLink,
  PartnerOfferPage,
  PartnerSlotSheet,
  SlotContactsList,
  startSlotServiceUseCase,
  useSlotArrival,
} from '../../domain/bookings';
import { AboutTermsView, SupportView } from '../../domain/content';
import { EventSessionsField } from '../../domain/events';
import { MonthVisitsTile, ReportsView } from '../../domain/insights';
import { NotificationSettingsView, SalesAlertsSummary } from '../../domain/notifications';
import type { PartnerProfile, SubscriptionPlan } from '../../domain/partners';
import {
  getPartnerProfileUseCase,
  localizePlanNames,
  MyListingClaimsCards,
  openPartnerPanelUseCase,
  PartnerPanel,
  PartnerPanelFrame,
} from '../../domain/partners';
import { useAccount } from '../../domain/user';
import {
  CheckoutModal,
  isPaidPlanId,
  PartnerDebtsPanel,
  PartnerPaymentAccountPage,
  PartnerPaymentAccountsPage,
  PartnerStatementPanel,
  type PlanPeriodOption,
  PlanSubscriptionCard,
} from '../../domain/payment';
import { PromoCodesPage } from '../../domain/promotions';
import { RecentItemReviews } from '../../domain/reviews';
import { MySupportCasesProvider } from '../../domain/support';
import {
  EventGuestsPanel,
  EventPromotersPanel,
  GateStaffPage,
  PartnerSessionSheet,
  SessionOfflineList,
} from '../../domain/ticketing';
import { useLocalizedRouting } from '../../shared/hooks/useLocalizedRouting';
import { useUI } from '../../shared/stores/useUIStore';
import { MessagePage } from '../../ui/components/MessagePage';
import { PANEL_LINK_PARAMS, readPanelTarget } from '../panelDeepLink';
import { EventPaymentAccountCard } from './EventPaymentAccountCard';
import { PartnerBookingsComposition } from './PartnerBookingsComposition';
import { PartnerEventTicketingComposition } from './PartnerEventTicketingComposition';
import { PayoutHelpAction } from './PayoutHelpAction';

export function PartnerPortalComposition() {
  const openClaim = useClaimStore((state) => state.open);
  const { t, i18n } = useTranslation();
  const { user, loading } = useAccount();
  const { openLoginModal } = useUI();
  const { goTo } = useLocalizedRouting();
  const arriveAtSlot = useSlotArrival();
  // Destino de um aviso do dia (D41), vindo do push ou da central pela URL.
  const [searchParams, setSearchParams] = useSearchParams();
  const openAt = useMemo(() => readPanelTarget(searchParams), [searchParams]);
  const clearOpenAt = useCallback(
    () =>
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const name of PANEL_LINK_PARAMS) next.delete(name);
          return next;
        },
        { replace: true }
      ),
    [setSearchParams]
  );

  const [profile, setProfile] = useState<PartnerProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [catalogPlans, setPlans] = useState<SubscriptionPlan[]>([]);
  const plans = useMemo(
    () => localizePlanNames(catalogPlans, i18n.language, (id) => t(`listingPlan.planNames.${id}`)),
    [catalogPlans, i18n.language, t]
  );
  const [profileVersion, setProfileVersion] = useState(0);
  const periodOptions = useMemo<PlanPeriodOption[]>(
    () =>
      plans.flatMap((plan) =>
        isPaidPlanId(plan.id) && plan.isActive !== false
          ? [{ id: plan.id, name: plan.name, priceMinor: plan.priceMinor }]
          : []
      ),
    [plans]
  );

  useEffect(() => {
    let active = true;
    getActiveSubscriptionPlansUseCase()
      .then((loadedPlans) => {
        if (active) {
          setPlans(loadedPlans as unknown as SubscriptionPlan[]);
        }
      })
      .catch((err) => {
        console.error('[PartnerPortalComposition] Erro ao carregar planos:', err);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (loading) {
      return;
    }
    if (!user) {
      setProfileLoading(false);
      return;
    }

    if (user.role !== UserRole.PARTNER) {
      setProfileError('pages.partnerOnly');
      setProfileLoading(false);
      return;
    }

    let active = true;
    // Recarga depois da compra de plano: mantém o painel na tela em vez do carregamento inicial.
    setProfileLoading(profileVersion === 0);
    setProfileError(null);

    // A primeira abertura reaproveita o que o toque no botão já começou a buscar (D40).
    (profileVersion === 0
      ? openPartnerPanelUseCase(user.uid).profile
      : getPartnerProfileUseCase(user.uid)
    )
      .then((result) => {
        if (!active) {
          return;
        }
        if (!result) {
          setProfileError('pages.partnerProfileNotFound');
          setProfile(null);
          return;
        }
        setProfile(result);
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        console.error('[PartnerPortalComposition]', error);
        setProfileError('pages.partnerProfileLoadError');
        setProfile(null);
      })
      .finally(() => {
        if (active) {
          setProfileLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [user, loading, profileVersion]);

  // Moldura do painel enquanto o login e o perfil chegam, nunca spinner (D40, DESIGN.md P13).
  if (loading || profileLoading) {
    return <PartnerPanelFrame uid={user?.uid} onBack={() => goTo('explore')} />;
  }

  if (!user) {
    return (
      <MessagePage
        icon={LogIn}
        title={t('pages.partnerAreaTitle')}
        description={t('pages.partnerLoginRequired')}
        actionLabel={t('pages.signIn')}
        onAction={openLoginModal}
      />
    );
  }

  // Nome do estabelecimento de um CNPJ, para Contas de recebimento (p22).
  const establishmentNameFor = (itemIds: string[]) =>
    profile?.businesses?.find((business) => itemIds.includes(business.businessId))?.businessName ??
    null;

  if (profile?.status === 'suspended') {
    return (
      <MessagePage
        icon={ShieldAlert}
        title={t('pages.partnerSuspendedTitle')}
        description={t('pages.partnerSuspended')}
        actionLabel={t('pages.backHome')}
        onAction={() => goTo('explore')}
      />
    );
  }

  // O portal esconde o cabeçalho e a navegação; a ação leva de volta ao guia.
  if (profileError || !profile) {
    return (
      <MessagePage
        icon={ShieldAlert}
        title={t('pages.partnerAreaTitle')}
        description={t(profileError ?? 'pages.partnerProfileNotFound')}
        actionLabel={t('pages.backHome')}
        onAction={() => goTo('explore')}
      />
    );
  }

  return (
    <PartnerPanel
      key={profileVersion}
      profile={profile}
      onPlanPurchased={() => setProfileVersion((version) => version + 1)}
      openAt={openAt}
      onOpenAtDone={clearOpenAt}
      subscriptionPlans={plans}
      renderReports={({ items, events, unansweredReviews, itemId, onOpenItem }) => (
        <ReportsView
          items={items}
          events={events}
          unansweredByItem={unansweredReviews}
          itemId={itemId}
          onOpenItem={onOpenItem}
        />
      )}
      renderCheckoutModal={({
        isOpen,
        onClose,
        itemId,
        planId,
        itemName,
        amountMinor,
        onPaymentSuccess,
      }) =>
        isPaidPlanId(planId) ? (
          <CheckoutModal
            isOpen={isOpen}
            onClose={onClose}
            itemId={itemId}
            planId={planId}
            itemName={itemName}
            amountMinor={amountMinor}
            onPaymentSuccess={onPaymentSuccess}
          />
        ) : null
      }
      renderPlanSubscription={(itemId, onLiveChange) => (
        <PlanSubscriptionCard itemId={itemId} plans={periodOptions} onLiveChange={onLiveChange} />
      )}
      renderCatalog={{
        renderOffers: ({
          items,
          creating,
          onCreatingChange,
          inPage,
          onOpenCoupons,
          onOpenPage,
          version,
        }) =>
          !onOpenPage ||
          (inPage && !items.some((item) => isBookableCategory(item.category))) ? null : (
            <PartnerBookingsComposition
              items={items}
              creating={creating}
              onCreatingChange={onCreatingChange}
              onOpenCoupons={onOpenCoupons}
              onOpenPage={onOpenPage}
              version={version}
              inPage={inPage}
            />
          ),
        renderOfferPage: (props) => <PartnerOfferPage {...props} />,
        renderOffersLink: (props) => <ListingOffersLink {...props} />,
        renderVisits: (itemId, onOpenPlan) => (
          <MonthVisitsTile itemId={itemId} onOpenPlan={onOpenPlan} />
        ),
        renderReviews: (itemId, onOpen) => <RecentItemReviews itemId={itemId} onOpen={onOpen} />,
        renderGuests: ({ eventId, eventTitle, openSessions, allSessions, onChanged }) => (
          <EventGuestsPanel
            eventListingId={eventId}
            eventTitle={eventTitle}
            sessions={openSessions}
            allSessions={allSessions}
            onChanged={onChanged}
          />
        ),
        renderPromoters: (eventId) => <EventPromotersPanel eventListingId={eventId} />,
      }}
      renderEventTicketingManager={(eventListingId) => (
        <PartnerEventTicketingComposition eventListingId={eventListingId} lotsOnly />
      )}
      renderHomeTop={() => (
        <MyListingClaimsCards
          onResend={(claim) =>
            openClaim({
              itemId: claim.itemId,
              name: claim.listingName,
              category: '',
              city: null,
              image: null,
            })
          }
        />
      )}
      renderNotificationsHint={() => <SalesAlertsSummary />}
      renderGateStaff={() => <GateStaffPage />}
      renderCoupons={({ scope }) => <PromoCodesPage scope={scope} />}
      renderEventAccountCard={(establishmentId, establishmentName) => (
        <EventPaymentAccountCard
          establishmentId={establishmentId}
          establishmentName={establishmentName}
        />
      )}
      renderEventSessionsField={(props) => <EventSessionsField {...props} />}
      renderEarnings={{
        renderStatement: () => (
          <MySupportCasesProvider>
            <PartnerStatementPanel renderHelp={(entry) => <PayoutHelpAction entry={entry} />} />
          </MySupportCasesProvider>
        ),
        renderDebts: () => <PartnerDebtsPanel />,
        renderAccounts: ({ onOpenAccount }) => (
          <PartnerPaymentAccountsPage
            nameFor={establishmentNameFor}
            onOpenAccount={onOpenAccount}
          />
        ),
        renderAccount: (accountKey) => <PartnerPaymentAccountPage accountKey={accountKey} />,
      }}
      renderAgora={{
        arrive: (item) => arriveAtSlot(item.parentId, item.id),
        start: (item) => startSlotServiceUseCase(item.parentId, item.id),
        renderCodeSheet: ({ item, noShowAllowed, onClose, onChanged }) => (
          <EstablishmentCodeSheet
            guideItemId={item.establishmentIds[0] ?? ''}
            offerId={item.parentId}
            slotId={item.id}
            noShowAllowed={noShowAllowed}
            onClose={onClose}
            onChanged={onChanged}
          />
        ),
        renderContacts: (item, version) => (
          <SlotContactsList offerId={item.parentId} slotId={item.id} version={version} />
        ),
        // Evento guarda a lista de ingressos; atração, só as chaves que conferem o QR (C5).
        renderOffline: (item, render) =>
          item.kind === 'session' ? (
            <SessionOfflineList occurrenceId={item.id}>
              {(state) => render({ kind: 'list', ...state })}
            </SessionOfflineList>
          ) : (
            <EntryOfflineKeys offerId={item.parentId}>
              {(state) => render({ kind: 'keys', count: null, updatedAt: null, ...state })}
            </EntryOfflineKeys>
          ),
      }}
      renderSlotSheet={({ item, gate, onClose, onChanged }) => (
        <PartnerSlotSheet
          offerId={item.parentId}
          slotId={item.id}
          startAtCheckIn={gate}
          onClose={onClose}
          onChanged={onChanged}
        />
      )}
      renderSessionSheet={({ item, gate, onClose, onChanged }) => (
        <PartnerSessionSheet
          eventListingId={item.parentId}
          occurrenceId={item.id}
          title={item.title}
          sold={item.sold}
          courtesies={item.courtesies ?? 0}
          startAtGate={gate}
          onClose={onClose}
          onChanged={onChanged}
        />
      )}
      renderAccountView={(view) =>
        view === 'notifications' ? (
          <NotificationSettingsView isPartner />
        ) : view === 'terms' ? (
          <AboutTermsView document="partner" />
        ) : (
          <SupportView initialTopic="partners" />
        )
      }
    />
  );
}
