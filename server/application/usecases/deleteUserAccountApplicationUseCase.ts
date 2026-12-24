import { anonymizeBuyerBookingsUseCase, archiveOffersByOwnerUseCase } from '../../domain/bookings';
import { eraseCasePersonUseCase } from '../../domain/casework';
import { deleteUserFavoritesUseCase } from '../../domain/favorites';
import { deleteResourcesByOwnerUseCase } from '../../domain/guide';
import { deleteUserNotificationsUseCase } from '../../domain/notifications';
import {
  deleteOwnerListingPlansUseCase,
  deleteOwnerListingVerificationsUseCase,
  deleteClaimantListingClaimsUseCase,
  deletePartnerProfileUseCase,
} from '../../domain/partners';
import {
  cancelPartnerPlanSubscriptionsUseCase,
  eraseDisputePersonUseCase,
  eraseRefundRecoveryPersonUseCase,
} from '../../domain/payment';
import { anonymizeGateStaffUseCase } from '../../domain/gateStaff';
import { deleteReviewsByUserUseCase } from '../../domain/reviews';
import {
  anonymizeCourtesyGuestUseCase,
  anonymizePromoterUseCase,
  anonymizeTicketingUserUseCase,
} from '../../domain/ticketing';
import { deleteUserAccountUseCase, releaseUsernamesUseCase } from '../../domain/users';
import { assertAccountCanDeleteApplicationUseCase } from './accountClosure/assertAccountCanDeleteApplicationUseCase';
import { closeOwnerEventsApplicationUseCase } from './accountClosure/closeOwnerEventsApplicationUseCase';
import { deleteVerificationFiles } from './listingVerification/deleteVerificationFiles';

export interface UserDeletionCoordinatorDependencies {
  /**
   * Recusa com vendas em andamento (reserva ativa, sessão futura com ingressos, multa ou repasse
   * pendente), antes de apagar qualquer coisa (travas aprovadas em 2026-11-16).
   */
  assertCanClose?: (uid: string) => Promise<void>;
  deleteReviewsByUser: (uid: string) => Promise<void>;
  deletePartnerProfile: (uid: string) => Promise<void>;
  deleteResourcesByOwner: (uid: string) => Promise<void>;
  /** As ofertas do dono saem do app (arquivadas, sem a cópia pública). */
  archiveOffersByOwner?: (uid: string) => Promise<void>;
  /** Evento com vendas no histórico fica arquivado; sem vendas, é apagado. */
  deleteEventsByOwner?: (uid: string) => Promise<void>;
  /** Verificações, documentos cifrados e arquivos enviados (D12). */
  deleteListingVerifications?: (uid: string) => Promise<void>;
  /** Pedidos de "Sou o dono" (D35) e os documentos enviados. */
  deleteListingClaims?: (uid: string) => Promise<void>;
  /** Planos dos estabelecimentos (D11): cancela as assinaturas no Stripe e apaga os planos. */
  deleteListingPlans?: (uid: string) => Promise<void>;
  /** Reservas do comprador: tira endereço e nomes e mantém o registro financeiro (§7.5, D20). */
  anonymizeBuyerBookings?: (uid: string) => Promise<void>;
  /** Pedidos, ingressos, transferências e lista de espera: sai nome e e-mail, fica o registro (§7.5). */
  anonymizeTicketing?: (uid: string) => Promise<void>;
  /** Conversas com o atendimento: apagadas; o caso fica sem a pessoa (D54, §7.5). */
  eraseSupportCases?: (uid: string) => Promise<void>;
  /** Reembolsos recusados: sai a pessoa e a chave Pix; fica o registro financeiro (D56, §7.5). */
  eraseRefundRecoveries?: (uid: string) => Promise<void>;
  /** Contestações no banco: sai a pessoa, fica o registro financeiro (D56, §7.5). */
  eraseDisputes?: (uid: string) => Promise<void>;
  /** Avisos e escolhas de notificação (D25, §7.5). */
  deleteNotifications?: (uid: string) => Promise<void>;
  /** O que a pessoa favoritou (§7.5). */
  deleteFavorites?: (uid: string) => Promise<void>;
  /** O @ fica reservado por 14 dias e depois é liberado (D21). */
  releaseUsernames?: (uid: string) => Promise<void>;
  deleteUserAccount: (uid: string) => Promise<void>;
}

export async function deleteUserAccountApplicationUseCase(
  uid: string,
  deps: UserDeletionCoordinatorDependencies = {
    assertCanClose: (id) => assertAccountCanDeleteApplicationUseCase(id),
    deleteReviewsByUser: (id) => deleteReviewsByUserUseCase(id),
    deletePartnerProfile: (id) => deletePartnerProfileUseCase(id),
    deleteResourcesByOwner: (id) => deleteResourcesByOwnerUseCase(id),
    archiveOffersByOwner: (id) => archiveOffersByOwnerUseCase(id),
    deleteEventsByOwner: (id) => closeOwnerEventsApplicationUseCase(id),
    deleteListingVerifications: async (id) =>
      deleteVerificationFiles(await deleteOwnerListingVerificationsUseCase(id)),
    deleteListingClaims: async (id) =>
      deleteVerificationFiles(await deleteClaimantListingClaimsUseCase(id)),
    deleteListingPlans: async (id) => {
      await cancelPartnerPlanSubscriptionsUseCase(id);
      await deleteOwnerListingPlansUseCase(id);
    },
    anonymizeBuyerBookings: async (id) => {
      await anonymizeBuyerBookingsUseCase(id);
    },
    anonymizeTicketing: async (id) => {
      await anonymizeTicketingUserUseCase(id);
      // A lista de convidados do organizador guarda @ e nome públicos (D27).
      await anonymizeCourtesyGuestUseCase(id);
      await anonymizePromoterUseCase(id);
      // A equipe da portaria guarda @ e nome públicos de quem foi convidado (C1).
      await anonymizeGateStaffUseCase(id);
    },
    eraseSupportCases: async (id) => {
      await eraseCasePersonUseCase(id);
    },
    eraseRefundRecoveries: async (id) => {
      await eraseRefundRecoveryPersonUseCase(id);
    },
    eraseDisputes: (id) => eraseDisputePersonUseCase(id),
    deleteNotifications: (id) => deleteUserNotificationsUseCase(id),
    deleteFavorites: (id) => deleteUserFavoritesUseCase(id),
    releaseUsernames: (id) => releaseUsernamesUseCase(id),
    deleteUserAccount: (id) => deleteUserAccountUseCase(id),
  }
): Promise<void> {
  if (!uid) {
    throw new Error('UID do usuário é obrigatório para exclusão');
  }

  if (deps.assertCanClose) {
    await deps.assertCanClose(uid);
  }
  await deps.deleteReviewsByUser(uid);
  if (deps.archiveOffersByOwner) {
    await deps.archiveOffersByOwner(uid);
  }
  await deps.deleteResourcesByOwner(uid);
  if (deps.deleteEventsByOwner) {
    await deps.deleteEventsByOwner(uid);
  }
  if (deps.deleteListingClaims) {
    await deps.deleteListingClaims(uid);
  }
  if (deps.deleteListingVerifications) {
    await deps.deleteListingVerifications(uid);
  }
  if (deps.deleteListingPlans) {
    await deps.deleteListingPlans(uid);
  }
  if (deps.anonymizeBuyerBookings) {
    await deps.anonymizeBuyerBookings(uid);
  }
  if (deps.anonymizeTicketing) {
    await deps.anonymizeTicketing(uid);
  }
  if (deps.eraseSupportCases) {
    await deps.eraseSupportCases(uid);
  }
  if (deps.eraseRefundRecoveries) {
    await deps.eraseRefundRecoveries(uid);
  }
  if (deps.eraseDisputes) {
    await deps.eraseDisputes(uid);
  }
  if (deps.deleteNotifications) {
    await deps.deleteNotifications(uid);
  }
  if (deps.deleteFavorites) {
    await deps.deleteFavorites(uid);
  }
  if (deps.releaseUsernames) {
    await deps.releaseUsernames(uid);
  }
  await deps.deletePartnerProfile(uid);
  await deps.deleteUserAccount(uid);
}
