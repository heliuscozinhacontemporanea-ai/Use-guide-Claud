import { type CSSProperties, type ReactNode, Suspense, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuditConsoleStack } from '../../domain/audit';
import {
  MyCasesHomeRow,
  openCasePage,
  useCaseworkConsoleStack,
  useMyOpenCases,
} from '../../domain/casework';
import { usePaymentMonitorConsoleStack } from '../../domain/paymentmonitor';
import {
  type ConsoleMe,
  openStaffConsolePage,
  StaffHomeContent,
  StaffNoAccessContent,
  useStaffConsoleStack,
  useStaffTeamBadge,
} from '../../domain/staff';
import { LG_MEDIA_QUERY, useMediaQuery } from '../../ui/hooks/useMediaQuery';
import { PushStack } from '../../ui/layouts/stack/PushStack';
import type { StackEntry } from '../../ui/layouts/stack/stackTypes';
import { ScreenFallback } from '../../ui/lazy/DelayedFallback';
import { CONSOLE_PATHS } from '../consolePaths';
import {
  AuditToolContent,
  CasesToolContent,
  PaymentChecksContent,
  SearchToolContent,
  StaffStepUpSheet,
  StaffTeamRoot,
  StripeWatchContent,
} from '../lazy/consoleScreens';
import { useNewConsoleVersion } from '../version/useNewConsoleVersion';
import { ConsoleHomeHeader, ConsoleToolHeader, ConsoleTopBar } from './ConsoleHeaders';
import { ConsolePage } from './ConsolePage';
import { ConsoleRail } from './ConsoleRail';
import { ConsoleTiles } from './ConsoleTiles';
import { ConsoleToday } from './ConsoleToday';
import { ConsoleVersionBar } from './ConsoleVersionBar';
import {
  CASE_PERMISSIONS,
  CONSOLE_TOOLS,
  type ConsoleTool,
  type ConsoleToolId,
  canOpenTool,
  consoleToolOf,
} from './consoleTools';

/** Com a faixa da versão nova embaixo, a área segura do aparelho é dela, não do pé da página. */
const BAR_TAKES_SAFE_AREA = { '--page-safe-bottom': '0px' } as CSSProperties;

/**
 * O console por dentro (IN0, EQ1, AU1 e as telas da D54; PC0, PC4, PC5 no computador). No celular, o Início é a base e
 * cada ferramenta entra por cima, com o `<`; no computador, o trilho fica parado à esquerda e a
 * ferramenta ocupa o resto. As páginas (atendimento, ficha, Equipe, Minha conta, Auditoria) entram por cima nos
 * dois, pelo histórico. Ferramenta fora do papel mostra o EN5. A faixa da versão nova (D47) fica
 * embaixo da pilha, fora dela: as páginas encolhem e o botão de cada uma sobe acima da faixa.
 */
export function ConsoleShell({ me }: { me: ConsoleMe }) {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const wide = useMediaQuery(LG_MEDIA_QUERY);
  const permissions = useMemo(() => new Set(me.permissions), [me.permissions]);
  const tools = CONSOLE_TOOLS.filter((item) => canOpenTool(item, permissions));
  const staffStack = useStaffConsoleStack(me, {
    openBefore: () => void closePages().then(() => navigate(CONSOLE_PATHS.before)),
  });
  const auditStack = useAuditConsoleStack();
  const monitorStack = usePaymentMonitorConsoleStack();
  const caseworkSession = useMemo(
    () => ({ permissions, StepUpSheet: StaffStepUpSheet }),
    [permissions]
  );
  const caseworkStack = useCaseworkConsoleStack(caseworkSession);
  const worksCases = CASE_PERMISSIONS.some((permission) => permissions.has(permission));
  const myCases = useMyOpenCases(worksCases ? me.member.uid : null);
  const badges = { casos: myCases.length, equipe: useStaffTeamBadge(me) };
  const outdated = useNewConsoleVersion();
  const name = me.member.displayName ?? me.member.workEmail ?? '';
  const tool = consoleToolOf(location.pathname);

  // A Equipe fica por cima quando mais de uma tem página aberta: fecha de cima para baixo.
  async function closePages() {
    await staffStack.closeAll();
    await caseworkStack.closeAll();
    await auditStack.closeAll();
    await monitorStack.closeAll();
  }

  if (!tool) return <Navigate to={CONSOLE_PATHS.home} replace />;
  const allowed = canOpenTool(tool, permissions);

  const openTool = (next: ConsoleTool) => {
    if (next.id === tool.id) return;
    void closePages().then(() => navigate(next.path));
  };
  const openToolById = (id: ConsoleToolId) => {
    const next = CONSOLE_TOOLS.find((item) => item.id === id);
    if (next) openTool(next);
  };
  const openAccount = () => openStaffConsolePage({ view: 'account' });
  const back = () => {
    if (staffStack.entries.length > 0) staffStack.back();
    else if (caseworkStack.entries.length > 0) caseworkStack.back();
    else if (auditStack.entries.length > 0) auditStack.back();
    else if (monitorStack.entries.length > 0) monitorStack.back();
    // Aberto direto por um link, não há para onde voltar no histórico do console.
    else if (location.key === 'default') navigate(CONSOLE_PATHS.home, { replace: true });
    else navigate(-1);
  };

  const home = (isWide: boolean) => (
    <StaffHomeContent
      me={me}
      wide={isWide}
      onOpenAccount={openAccount}
      casework={
        myCases.length > 0 && (
          <MyCasesHomeRow cases={myCases} onOpen={() => openToolById('casos')} />
        )
      }
    />
  );

  const body = (isWide: boolean): ReactNode => {
    if (!allowed) return <StaffNoAccessContent me={me} />;
    switch (tool.id) {
      case 'inicio':
        return home(isWide);
      case 'casos':
        return (
          <Suspense fallback={<ScreenFallback className="pt-2" />}>
            <CasesToolContent wide={isWide} />
          </Suspense>
        );
      case 'busca':
        return (
          <Suspense fallback={<ScreenFallback className="pt-2" />}>
            <SearchToolContent permissions={permissions} />
          </Suspense>
        );
      case 'financeiro':
        return (
          <Suspense fallback={<ScreenFallback className="pt-2" />}>
            <PaymentChecksContent wide={isWide} onOpenCase={openCasePage} />
          </Suspense>
        );
      case 'sistema':
        return (
          <Suspense fallback={<ScreenFallback className="pt-2" />}>
            <StripeWatchContent wide={isWide} onOpenCase={openCasePage} />
          </Suspense>
        );
      case 'equipe':
        return (
          <Suspense fallback={<ScreenFallback className="pt-2" />}>
            <StaffTeamRoot me={me} />
          </Suspense>
        );
      case 'auditoria':
        return (
          <Suspense fallback={<ScreenFallback className="pt-2" />}>
            <AuditToolContent permissions={me.permissions} wide={isWide} />
          </Suspense>
        );
    }
  };

  const pages = [
    ...monitorStack.entries,
    ...auditStack.entries,
    ...caseworkStack.entries,
    ...staffStack.entries,
  ];
  const entries: StackEntry[] = wide
    ? [
        {
          key: `wide-${tool.id}`,
          navBar: false,
          bare: true,
          render: () => (
            <div className="min-h-full">
              <ConsoleTopBar
                title={t(`tools.${tool.id}.name`)}
                subtitle={
                  tool.id === 'inicio' ? <ConsoleToday /> : t(`tools.${tool.id}.description`)
                }
                name={name}
                onAccount={openAccount}
              />
              <div className="mx-auto max-w-7xl px-8 py-6">{body(true)}</div>
            </div>
          ),
        },
        ...pages,
      ]
    : [
        {
          key: 'home',
          navBar: false,
          bare: true,
          render: () => (
            <ConsolePage navBar={false}>
              <ConsoleHomeHeader name={name} onAccount={openAccount} />
              <ConsoleTiles
                tools={tools}
                active={allowed ? 'inicio' : null}
                badges={badges}
                onOpen={openTool}
              />
              {/* A base continua sendo o Início, inclusive embaixo da ferramenta aberta. */}
              {allowed ? home(false) : <StaffNoAccessContent me={me} />}
            </ConsolePage>
          ),
        },
        ...(allowed && tool.id !== 'inicio'
          ? [
              {
                key: `tool-${tool.id}`,
                navBar: true,
                bare: true,
                render: () => (
                  <ConsolePage navBar>
                    <ConsoleToolHeader
                      icon={tool.icon}
                      title={t(`tools.${tool.id}.name`)}
                      description={t(`tools.${tool.id}.description`)}
                    />
                    <div className="mt-4">{body(false)}</div>
                  </ConsolePage>
                ),
              },
            ]
          : []),
        ...pages,
      ];

  return (
    <>
      {wide && <ConsoleRail tools={tools} active={tool.id} badges={badges} onOpen={openTool} />}
      <div
        className="fixed inset-0 flex flex-col lg:left-[76px]"
        style={outdated ? BAR_TAKES_SAFE_AREA : undefined}
      >
        <PushStack
          entries={entries}
          backLabel={t('settings.back')}
          onBack={back}
          className="relative flex-1 min-h-0"
        />
        <ConsoleVersionBar visible={outdated} />
      </div>
    </>
  );
}
