import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { usePageStack } from '../../../../ui/hooks/pageStack';
import { PushStack } from '../../../../ui/layouts/stack/PushStack';
import type { StackEntry } from '../../../../ui/layouts/stack/stackTypes';
import { readStaffSignInIntent } from '../../utils/staffSignInIntent';
import { StaffForgotPasswordPage } from './StaffForgotPasswordPage';
import { StaffSignInForm } from './StaffSignInForm';
import { staffSignInPages } from './staffSignInPages';

/**
 * Entrada da equipe (EN1) e "Esqueci a senha" (EN1b) por cima dela. Vindo da página de ação, chega com
 * o e-mail preenchido (CA2b) ou com o EN1b aberto (CA3).
 */
export function StaffSignInScreen() {
  const { t } = useTranslation();
  const pages = usePageStack(staffSignInPages);
  const location = useLocation();
  const navigate = useNavigate();
  const [intent] = useState(() => readStaffSignInIntent(location.state));
  const consumed = useRef(false);

  useEffect(() => {
    if (consumed.current || (!intent.email && !intent.forgot)) return;
    consumed.current = true;
    // O e-mail sai do histórico assim que preenche o campo; voltar ou recarregar não reabre o EN1b.
    navigate(location.pathname, { replace: true, state: null });
    if (intent.forgot && staffSignInPages.getPages().length === 0) staffSignInPages.push('forgot');
  }, [intent, location.pathname, navigate]);

  const entries: StackEntry[] = [
    {
      key: 'signIn',
      navBar: false,
      bare: true,
      render: () => (
        <StaffSignInForm
          defaultEmail={intent.email}
          onForgot={() => staffSignInPages.push('forgot')}
        />
      ),
    },
    ...pages.map((page, index) => ({
      key: `${page}-${index}`,
      title: t('forgot.title'),
      navBar: true,
      bare: true,
      render: () => <StaffForgotPasswordPage onDone={() => staffSignInPages.back()} />,
    })),
  ];
  return (
    <PushStack entries={entries} backLabel={t('settings.back')} onBack={staffSignInPages.back} />
  );
}
