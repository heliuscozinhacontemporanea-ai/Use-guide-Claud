import { useTranslation } from 'react-i18next';
import { ListEmpty, ListError, ListLoading } from '../../../ui/components/ListState';
import { ListCard } from '../../../ui/components/ListRows';
import { StackSubPage, useStackSubPage } from '../../../ui/layouts/stack/StackSubPage';
import { useMySupportCases } from '../hooks/mySupportCasesContext';
import { MySupportCasesProvider } from './MySupportCasesProvider';
import { SupportCaseRow } from './SupportCaseRow';
import { SupportConversationView } from './SupportConversationView';

/** Perfil › Configurações › Suporte › Seus atendimentos; o aviso de resposta abre direto a conversa. */
export function SupportCasesView() {
  return (
    <MySupportCasesProvider>
      <SupportCases />
    </MySupportCasesProvider>
  );
}

function SupportCases() {
  const { t } = useTranslation();
  const { cases, status, keep, reload } = useMySupportCases();
  const subPage = useStackSubPage();
  return (
    <div className="flex flex-col">
      {status === 'error' && <ListError message={t('supportCases.loadError')} onRetry={reload} />}
      {status === 'loading' && cases.length === 0 && (
        <ListLoading label={t('supportCases.loading')} />
      )}
      {status === 'ready' && cases.length === 0 && <ListEmpty message={t('supportCases.empty')} />}
      {cases.length > 0 && (
        <ListCard label={t('supportCases.menuTitle')}>
          {cases.map((item) => (
            <SupportCaseRow
              key={item.id}
              supportCase={item}
              showSubject
              onOpen={() => subPage.open(item.id)}
            />
          ))}
        </ListCard>
      )}
      {subPage.id && (
        <StackSubPage title={t('supportCases.helpTitle')}>
          <SupportConversationView key={subPage.id} caseId={subPage.id} onChanged={keep} />
        </StackSubPage>
      )}
    </div>
  );
}
