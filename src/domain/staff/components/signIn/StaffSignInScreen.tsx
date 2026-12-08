import { useTranslation } from 'react-i18next';
import { usePageStack } from '../../../../ui/hooks/pageStack';
import { PushStack } from '../../../../ui/layouts/stack/PushStack';
import type { StackEntry } from '../../../../ui/layouts/stack/stackTypes';
import { StaffForgotPasswordPage } from './StaffForgotPasswordPage';
import { StaffSignInForm } from './StaffSignInForm';
import { staffSignInPages } from './staffSignInPages';

/** Entrada da equipe (EN1) e "Esqueci a senha" (EN1b) por cima dela. */
export function StaffSignInScreen() {
  const { t } = useTranslation();
  const pages = usePageStack(staffSignInPages);
  const entries: StackEntry[] = [
    {
      key: 'signIn',
      navBar: false,
      bare: true,
      render: () => <StaffSignInForm onForgot={() => staffSignInPages.push('forgot')} />,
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
