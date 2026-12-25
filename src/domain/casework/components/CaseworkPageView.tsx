import { useTranslation } from 'react-i18next';
import { ListLoading } from '../../../ui/components/ListState';
import { ConsoleScreen } from '../../../ui/console/ConsoleScreen';
import { useOpenCase } from '../hooks/useCaseDetail';
import type { CaseDetail } from '../types/casework';
import type { CaseworkSession } from '../types/caseworkSession';
import { CasePage } from './case/CasePage';
import { CaseReplyPage } from './case/CaseReplyPage';
import type { CaseDecisionView, CaseworkPage } from './caseworkPages';
import { CaseAskReturnPage } from './decisions/CaseAskReturnPage';
import { CaseForwardPage } from './decisions/CaseForwardPage';
import { CaseIncidentPage } from './decisions/CaseIncidentPage';
import { CaseManualReturnPage } from './decisions/CaseManualReturnPage';
import { CaseRefundPage } from './decisions/CaseRefundPage';
import { CaseReopenPage } from './decisions/CaseReopenPage';
import { DisputeAcceptPage } from './decisions/DisputeAcceptPage';
import { DisputeConcludePage } from './decisions/DisputeConcludePage';
import { DisputeDefensePage } from './decisions/DisputeDefensePage';
import { OpenRecordReasonPage } from './decisions/OpenRecordReasonPage';
import { OutsideRefundPage } from './decisions/OutsideRefundPage';
import { PaymentReturnPage } from './decisions/PaymentReturnPage';
import { PixApprovalPage } from './decisions/PixApprovalPage';
import { PixDeclinePage } from './decisions/PixDeclinePage';
import { PixKeyProblemPage } from './decisions/PixKeyProblemPage';
import { PixPaymentPage } from './decisions/PixPaymentPage';
import { RecordContactPage } from './decisions/RecordContactPage';
import { PurchaseRecordPage } from './record/PurchaseRecordPage';

/** Páginas de Casos e da Busca, num pedaço só baixado quando a primeira abre (DESIGN.md P11). */
export function CaseworkPageView({
  page,
  session,
}: {
  page: CaseworkPage;
  session: CaseworkSession;
}) {
  switch (page.view) {
    case 'case':
      return <CasePage id={page.id} session={session} />;
    case 'record':
      return <PurchaseRecordPage purchase={page.purchase} reason={page.reason} />;
    case 'openReason':
      return <OpenRecordReasonPage purchase={page.purchase} />;
    case 'contact':
      return <RecordContactPage purchase={page.purchase} />;
    default:
      return <CaseDecision view={page.view} id={page.id} session={session} />;
  }
}

/** A decisão usa o atendimento que a página de baixo já leu: abrir de novo seria outra leitura auditada. */
function CaseDecision({
  view,
  id,
  session,
}: {
  view: CaseDecisionView;
  id: string;
  session: CaseworkSession;
}) {
  const { t } = useTranslation();
  const supportCase = useOpenCase(id);
  if (!supportCase) {
    return (
      <ConsoleScreen>
        <ListLoading label={t('common.loading')} />
      </ConsoleScreen>
    );
  }
  switch (view) {
    case 'reply':
      return <CaseReplyPage supportCase={supportCase} />;
    case 'forward':
      return <CaseForwardPage supportCase={supportCase} />;
    case 'askReturn':
      return <CaseAskReturnPage supportCase={supportCase} />;
    case 'manualReturn':
      return <CaseManualReturnPage supportCase={supportCase} session={session} />;
    case 'refund':
      return <CaseRefundPage supportCase={supportCase} session={session} />;
    case 'incident':
    case 'fix':
      return <CaseIncidentPage supportCase={supportCase} step={view} />;
    case 'reopen':
      return <CaseReopenPage supportCase={supportCase} />;
    case 'decidePix':
    case 'payPix':
    case 'declinePix':
    case 'pixKeyProblem':
      return <RecoveryDecision view={view} supportCase={supportCase} session={session} />;
    case 'defendDispute':
    case 'acceptDispute':
    case 'concludeDispute':
      return <DisputeDecision view={view} supportCase={supportCase} session={session} />;
    case 'cancelPurchase':
    case 'keepPurchase':
      return supportCase.outsideRefund ? (
        <OutsideRefundPage
          id={id}
          refund={supportCase.outsideRefund}
          decision={view === 'cancelPurchase' ? 'cancel' : 'keep'}
          session={session}
        />
      ) : null;
    case 'returnPayment':
      return <PaymentReturnPage supportCase={supportCase} session={session} />;
  }
}

/** Passos do reembolso recusado (D56); o servidor só manda o reembolso neste tipo de caso. */
function RecoveryDecision({
  view,
  supportCase,
  session,
}: {
  view: Extract<CaseDecisionView, 'decidePix' | 'payPix' | 'declinePix' | 'pixKeyProblem'>;
  supportCase: CaseDetail;
  session: CaseworkSession;
}) {
  const recovery = supportCase.refundRecovery;
  if (!recovery) return null;
  switch (view) {
    case 'decidePix':
      return <PixApprovalPage supportCase={supportCase} recovery={recovery} session={session} />;
    case 'payPix':
      return <PixPaymentPage supportCase={supportCase} recovery={recovery} session={session} />;
    case 'declinePix':
      return <PixDeclinePage supportCase={supportCase} session={session} />;
    case 'pixKeyProblem':
      return <PixKeyProblemPage supportCase={supportCase} session={session} />;
  }
}

/** Passos da compra contestada no banco (D56); o servidor só manda a contestação neste tipo de caso. */
function DisputeDecision({
  view,
  supportCase,
  session,
}: {
  view: Extract<CaseDecisionView, 'defendDispute' | 'acceptDispute' | 'concludeDispute'>;
  supportCase: CaseDetail;
  session: CaseworkSession;
}) {
  const { dispute } = supportCase;
  if (!dispute) return null;
  const Page = {
    defendDispute: DisputeDefensePage,
    acceptDispute: DisputeAcceptPage,
    concludeDispute: DisputeConcludePage,
  }[view];
  return <Page id={supportCase.id} dispute={dispute} session={session} />;
}
