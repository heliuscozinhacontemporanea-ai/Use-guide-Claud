import { Handshake, Megaphone, ScanLine, ShoppingBag, User } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatBusinessDate } from '../../../shared/utils/businessDateTime';
import { getUserInitials } from '../../../shared/utils/formatters';
import { TextButton } from '../../../ui/components/TextButton';
import type { UserSession } from '../../auth';
import { MenuRow } from './menu/MenuRow';
import { ProfileAvatar } from './menu/ProfileAvatar';
import { SignInPanel } from './menu/SignInPanel';

interface MainMenuViewProps {
  user: UserSession | null;
  userData: { firstName: string; lastName: string };
  /** @ da conta (D21), ao lado do nome no topo do Perfil (D37); `null` enquanto não escolheu. */
  username: string | null;
  /** Data de criação da conta (ISO), para "No Use Guide desde…". */
  memberSince: string | null;
  isAdmin: boolean;
  isPartner: boolean;
  isUploading: boolean;
  photoURL: string | null;
  onAccountOpen: () => void;
  /** Compras e pagamentos, na lista do Perfil (D37). */
  onPurchasesOpen: () => void;
  onPartnersOpen: () => void;
  /** Sem conta: o convite cria a conta e depois abre o Seja parceiro (D35, item 9). */
  onPartnerInvite: () => void;
  /** Sem conta: "Termos e políticas" (D35 1b). */
  onOpenTerms: () => void;
  onAdminOpen: () => void;
  /** Toque no "Meu painel": o painel começa a carregar antes de abrir (D40). */
  onAdminIntent?: () => void;
  onLogout: () => void;
  onPhotoClick: () => void;
  /** "Próximo" e os cartões de ingressos, reservas, favoritos e avaliações, da composição. */
  highlights?: ReactNode;
  /** Divulgação (D27): só para quem divulga ou foi convidado a divulgar algum evento. */
  onPromotionsOpen?: () => void;
  /** Portaria (C1): só para quem está na equipe ou foi convidado para a portaria de um evento. */
  onGateOpen?: () => void;
}

/**
 * Tela principal do menu (D19): perfil com login; sem login, entrar ou cadastrar. O `<` que fecha e
 * o título ficam na barra fixa da folha do perfil (D33).
 */
export function MainMenuView({
  user,
  userData,
  username,
  memberSince,
  isAdmin,
  isPartner,
  isUploading,
  photoURL,
  onAccountOpen,
  onPurchasesOpen,
  onPartnersOpen,
  onPartnerInvite,
  onOpenTerms,
  onAdminOpen,
  onAdminIntent,
  onLogout,
  onPhotoClick,
  highlights,
  onPromotionsOpen,
  onGateOpen,
}: MainMenuViewProps) {
  const { t, i18n } = useTranslation();
  const fullName = userData.firstName ? `${userData.firstName} ${userData.lastName}`.trim() : '';
  const name = fullName || user?.displayName || t('menu.userFallback');

  return (
    <>
      {user ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-4">
            <ProfileAvatar
              photoURL={photoURL}
              initials={getUserInitials(user.displayName || fullName, user.email)}
              isUploading={isUploading}
              onPhotoClick={onPhotoClick}
            />
            {/* Com a letra do sistema em 200%, o nome desce para baixo da foto em vez de partir. */}
            <div className="flex-1 min-w-[min(8rem,100%)]">
              <h2 className="text-heading font-display font-bold tracking-tight text-ink break-words">
                {name}
              </h2>
              {username && <p className="text-meta text-ink-muted break-all">@{username}</p>}
              {memberSince && (
                <p className="text-caption text-ink-muted">
                  {t('profile.memberSince', {
                    date: formatBusinessDate(memberSince, i18n.language, {
                      month: 'short',
                      year: 'numeric',
                    }),
                  })}
                </p>
              )}
            </div>
          </div>
          {highlights}
          {/* Quem ainda não é parceiro vê o convite abaixo dos atalhos (D35, item 9). */}
          {isAdmin || isPartner ? null : (
            <div className="flex flex-wrap items-center gap-3 p-4 rounded-card bg-surface border border-line">
              <div className="flex-1 min-w-[min(10rem,100%)]">
                <p className="text-body font-semibold text-ink break-words hyphens-auto">
                  {t('profile.partnerCard.title')}
                </p>
                <p className="text-meta text-ink-muted">{t('profile.partnerCard.text')}</p>
              </div>
              <button
                type="button"
                onClick={onPartnersOpen}
                className="max-w-full min-h-11 px-[min(1rem,8%)] py-2 break-words rounded-control bg-partner-soft border border-partner-line text-meta font-semibold text-partner focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/50"
              >
                {t('profile.partnerProgram')}
              </button>
            </div>
          )}
          <ul className="rounded-card bg-surface border border-line divide-y divide-line overflow-hidden">
            <MenuRow icon={User} label={t('profile.account')} onClick={onAccountOpen} />
            <MenuRow icon={ShoppingBag} label={t('purchases.menuItem')} onClick={onPurchasesOpen} />
            {onPromotionsOpen && (
              <MenuRow
                icon={Megaphone}
                label={t('promoters.user.menu')}
                onClick={onPromotionsOpen}
              />
            )}
            {onGateOpen && (
              <MenuRow icon={ScanLine} label={t('gateStaff.menu.label')} onClick={onGateOpen} />
            )}
            {isAdmin || isPartner ? (
              <MenuRow
                icon={Handshake}
                label={isAdmin ? t('menu.managementPanel') : t('menu.myPanel')}
                onClick={onAdminOpen}
                onIntent={onAdminIntent}
              />
            ) : null}
          </ul>
          <div className="pt-4 flex justify-center">
            <TextButton tone="danger" onClick={onLogout}>
              {t('profile.logout')}
            </TextButton>
          </div>
        </div>
      ) : (
        <SignInPanel onPartnerInvite={onPartnerInvite} onOpenTerms={onOpenTerms} />
      )}
    </>
  );
}
