import { useTranslation } from 'react-i18next';
import { usePageStack } from '../../../../ui/hooks/pageStack';
import { PushStack } from '../../../../ui/layouts/stack/PushStack';
import type { StackEntry } from '../../../../ui/layouts/stack/stackTypes';
import { useLeaveConsole } from '../../hooks/useLeaveConsole';
import type { ConsoleMe } from '../../types/staffConsole';
import { StaffAccountsPage } from './StaffAccountsPage';
import { StaffBeforeStartRoot } from './StaffBeforeStartRoot';
import { StaffConfidentialityPage } from './StaffConfidentialityPage';
import { StaffLgpdPage } from './StaffLgpdPage';
import { StaffRoleTrainingPage } from './StaffRoleTrainingPage';
import { type StaffBeforePage, staffBeforePages } from './staffBeforePages';

/**
 * Antes de começar (EN4): termo, LGPD e contas abrem o console; o treinamento de cada papel libera o
 * papel. O `<` volta ao console quando ele já abriu; antes disso, sair pede confirmação.
 */
export function StaffBeforeStartScreen({
  me,
  onOpenConsole,
}: {
  me: ConsoleMe;
  onOpenConsole: () => void;
}) {
  const { t } = useTranslation();
  const pages = usePageStack(staffBeforePages);
  const leave = useLeaveConsole();
  const done = () => staffBeforePages.back();

  const pageEntry = (page: StaffBeforePage, index: number): StackEntry => {
    const base = { key: `${page.view}-${index}`, navBar: true, bare: true };
    switch (page.view) {
      case 'terms':
        return {
          ...base,
          title: t('terms.title'),
          render: () => <StaffConfidentialityPage me={me} onDone={done} />,
        };
      case 'lgpd':
        return {
          ...base,
          title: t('lgpd.title'),
          render: () => <StaffLgpdPage me={me} onDone={done} />,
        };
      case 'accounts':
        return {
          ...base,
          title: t('accounts.title'),
          render: () => <StaffAccountsPage me={me} onDone={done} />,
        };
      case 'training':
        return {
          ...base,
          title: t('training.title', { role: t(`roleNames.${page.roleId}`) }),
          render: () => <StaffRoleTrainingPage me={me} roleId={page.roleId} onDone={done} />,
        };
    }
  };

  const back = () => {
    if (staffBeforePages.getPages().length > 0) {
      staffBeforePages.back();
      return;
    }
    if (me.firstAccessComplete) onOpenConsole();
    else void leave(true);
  };

  const entries: StackEntry[] = [
    {
      key: 'before',
      title: t('before.title'),
      navBar: true,
      bare: true,
      render: () => (
        <StaffBeforeStartRoot
          me={me}
          onOpen={(page) => staffBeforePages.push(page)}
          onOpenConsole={onOpenConsole}
        />
      ),
    },
    ...pages.map(pageEntry),
  ];
  return <PushStack entries={entries} backLabel={t('settings.back')} onBack={back} />;
}
