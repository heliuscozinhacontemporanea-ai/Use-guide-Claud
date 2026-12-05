import { useSearchParams } from 'react-router-dom';
import { prefetchPartnerPanelUseCase } from '../domain/partners';
import { prefetchChunk } from '../ui/lazy/loadChunk';
import { loadAdminPanel, loadPartnerPortal } from './lazy/screens';

// Tempo para a folha do Perfil terminar de descer por trás do painel (débito B50).
const PROFILE_SHEET_CLOSE_MS = 850;

interface PanelOpeningOptions {
  uid: string | null;
  isPartner: boolean;
  isAdmin: boolean;
  /** Relê o perfil: o papel de parceiro recém-liberado vem do Firestore. */
  refreshProfile: () => Promise<unknown>;
}

/** Abre os painéis em tela cheia (parceiro e admin) pela URL, a partir do topo, do Perfil ou do cadastro. */
export function usePanelOpening({ uid, isPartner, isAdmin, refreshProfile }: PanelOpeningOptions) {
  const [searchParams, setSearchParams] = useSearchParams();

  // Toque no atalho do painel (topo ou Perfil): código e dados da abertura começam a carregar (D40, P12).
  const prefetchPanel = () => {
    if (isPartner && uid) {
      prefetchChunk(loadPartnerPortal);
      prefetchPartnerPanelUseCase(uid);
    } else if (isAdmin) {
      prefetchChunk(loadAdminPanel);
    }
  };

  const openPanel = () => {
    const target = isAdmin ? 'admin' : isPartner ? 'partner' : null;
    if (!target) return;
    const showPanel = (closeProfile: boolean) =>
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (closeProfile) next.delete('menu');
          next.delete('admin');
          next.delete('partner');
          next.set(target, '1');
          return next;
        },
        { replace: true }
      );
    showPanel(false);
    setTimeout(() => showPanel(true), PROFILE_SHEET_CLOSE_MS);
  };

  const openPartnerPortalAfterSignup = async () => {
    await refreshProfile();
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('partners');
        next.delete('menu');
        next.set('partner', '1');
        return next;
      },
      { replace: true }
    );
  };

  return {
    isPartnerPortalOpen: searchParams.get('partner') === '1',
    isAdminOpen: searchParams.get('admin') === '1',
    prefetchPanel,
    openPanel,
    openPartnerPortalAfterSignup,
  };
}
