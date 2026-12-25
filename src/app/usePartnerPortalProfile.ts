import { useCallback, useEffect, useState } from 'react';
import { UserRole } from '../domain/auth';
import type { PartnerProfile } from '../domain/partners';
import { getPartnerProfileUseCase, openPartnerPanelUseCase } from '../domain/partners';

/** O perfil de parceiro que abre o painel; `error` é a chave do texto a mostrar. */
export function usePartnerPortalProfile(
  user: { uid: string; role: UserRole } | null,
  signingIn: boolean
) {
  const [profile, setProfile] = useState<PartnerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (signingIn) return;
    if (!user) {
      setLoading(false);
      return;
    }
    if (user.role !== UserRole.PARTNER) {
      setError('pages.partnerOnly');
      setLoading(false);
      return;
    }

    let active = true;
    // Recarga depois da compra de plano: mantém o painel na tela em vez do carregamento inicial.
    setLoading(version === 0);
    setError(null);

    // A primeira abertura reaproveita o que o toque no botão já começou a buscar (D40).
    const request =
      version === 0
        ? openPartnerPanelUseCase(user.uid).profile
        : getPartnerProfileUseCase(user.uid);
    request
      .then((result) => {
        if (!active) return;
        if (!result) setError('pages.partnerProfileNotFound');
        setProfile(result);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        console.error('[usePartnerPortalProfile]', cause);
        setError('pages.partnerProfileLoadError');
        setProfile(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, signingIn, version]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);
  return { profile, loading, error, version, reload };
}
