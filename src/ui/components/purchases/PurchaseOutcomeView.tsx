import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  isFinalOutcome,
  type PaymentOutcomeState,
  type PurchasePaymentStatus,
  usePaymentOutcome,
} from '../../../shared/hooks/usePaymentOutcome';
import { formatMoneyMinor } from '../../../shared/utils/money';
import { Skeleton } from '../Skeleton';
import {
  type PurchaseCopy,
  type PurchaseOutcomeActions,
  PurchaseOutcomeCard,
  type PurchaseOutcomeStep,
} from './PurchaseOutcomeCard';
import { PurchasePaymentCard } from './PurchasePaymentCard';

/** Como o domínio que vendeu consulta e retoma o pagamento. As funções precisam ser estáveis. */
export interface PurchasePaymentSource {
  load: () => Promise<PurchasePaymentStatus>;
  /** Formulário para pagar a mesma compra; `null` quando já não há o que pagar. */
  resume: () => Promise<{ clientSecret: string } | null>;
  /** Devolve a vaga para a venda sem esperar a rotina. */
  expire: () => Promise<unknown>;
  /** O Stripe avisou o navegador; adianta a confirmação, que continua sendo do webhook. */
  settle?: (paymentIntentId?: string) => void;
}

export interface PurchasePaymentFormProps {
  clientSecret: string;
  submitLabel?: string;
  onSucceeded: (paymentIntentId?: string) => void;
  onFailed: (message: string) => void;
}

export interface PurchasePayingFrame {
  form: ReactNode;
  error: string | null;
}

interface PurchaseOutcomeViewProps {
  copy: PurchaseCopy;
  source: PurchasePaymentSource;
  actions: PurchaseOutcomeActions;
  renderForm: (props: PurchasePaymentFormProps) => ReactNode;
  /** Moldura própria enquanto paga (o resumo do primeiro pagamento); sem ela, o cartão comum. */
  renderPaying?: (frame: PurchasePayingFrame) => ReactNode;
  /** Começa pelo formulário: compra recém-criada ou "Pagar" em Compras. */
  startPaying?: boolean;
  /** Formulário que já veio com a criação da compra. */
  initialClientSecret?: string;
  heading?: 'h1' | 'h2';
  /** A compra chegou ao fim (paga, vencida ou encerrada): não há passo para voltar. */
  onFinal?: () => void;
  /** `false` quando a compra acontece dentro de um cartão do anúncio. */
  framed?: boolean;
}

function stepOf(
  { status, slow, failed }: PaymentOutcomeState,
  payFailed: boolean
): PurchaseOutcomeStep {
  switch (status?.outcome) {
    case 'confirmed':
      return 'confirmed';
    // A tela sai daqui para Compras.
    case 'closed':
      return 'confirming';
    case 'expired':
      return 'expired';
    case 'late_refund':
      return 'lateRefund';
    default:
      if (payFailed) return 'payError';
      if (failed) return 'loadError';
      if (status?.outcome === 'declined') return 'declined';
      return slow ? 'slow' : 'confirming';
  }
}

/**
 * Do formulário ao fim do pagamento (D52): na página de volta do banco, no anúncio e em Compras. Quem
 * decide a situação é o servidor; esta tela só pergunta e mostra.
 */
export function PurchaseOutcomeView({
  copy,
  source,
  actions,
  renderForm,
  renderPaying,
  startPaying = false,
  initialClientSecret,
  heading = 'h2',
  onFinal,
  framed = true,
}: PurchaseOutcomeViewProps) {
  const { t, i18n } = useTranslation();
  const [clientSecret, setClientSecret] = useState(initialClientSecret ?? null);
  const [opening, setOpening] = useState(startPaying && !initialClientSecret);
  const [payFailed, setPayFailed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const outcome = usePaymentOutcome(source.load, { paying: clientSecret !== null });
  const { status, deadlineAt, refresh } = outcome;
  const final = isFinalOutcome(status?.outcome);
  const paying = !final && (opening || clientSecret !== null);

  const step = paying ? 'paying' : stepOf(outcome, payFailed);

  // No meio de outra tela, a troca de tamanho deixava o título fora da vista.
  const rootRef = useRef<HTMLDivElement>(null);
  const embedded = heading === 'h2';
  // biome-ignore lint/correctness/useExhaustiveDependencies: a rolagem acompanha a troca de situação.
  useEffect(() => {
    if (embedded) rootRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [embedded, step]);

  const openPayment = async () => {
    setPayFailed(false);
    setFormError(null);
    setOpening(true);
    try {
      const payment = await source.resume();
      if (payment) setClientSecret(payment.clientSecret);
      else refresh();
    } catch {
      setPayFailed(true);
      refresh();
    } finally {
      setOpening(false);
    }
  };

  const watch = () => {
    setClientSecret(null);
    setFormError(null);
    refresh();
  };

  const startedRef = useRef(false);
  const start = useEffectEvent(() => void openPayment());
  useEffect(() => {
    if (!startPaying || initialClientSecret || startedRef.current) return;
    startedRef.current = true;
    start();
  }, [startPaying, initialClientSecret]);

  // Acabou o prazo com o formulário aberto: o servidor diz se venceu ou se há um pagamento a caminho.
  const onDeadline = useEffectEvent(watch);
  const hasForm = clientSecret !== null;
  useEffect(() => {
    if (!hasForm || deadlineAt === null) return;
    const timer = setTimeout(onDeadline, Math.max(deadlineAt - Date.now(), 0));
    return () => clearTimeout(timer);
  }, [hasForm, deadlineAt]);

  const release = useEffectEvent(() => void source.expire().catch(() => undefined));
  const leave = useEffectEvent(() => actions.viewPurchases({ leaving: true }));
  const current = status?.outcome;
  const finish = useEffectEvent(() => onFinal?.());
  useEffect(() => {
    if (isFinalOutcome(current)) finish();
    if (current === 'expired') release();
    // Reembolsada, cancelada ou contestada: a situação completa está em Compras.
    if (current === 'closed') leave();
  }, [current]);

  const payment = () => {
    const form = clientSecret ? (
      renderForm({
        clientSecret,
        submitLabel: status
          ? t('purchaseOutcome.pay', {
              amount: formatMoneyMinor(status.totalMinor, i18n.language),
            })
          : undefined,
        onSucceeded: (paymentIntentId) => {
          source.settle?.(paymentIntentId);
          watch();
        },
        onFailed: setFormError,
      })
    ) : (
      <div role="status" data-loading="" className="space-y-3">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-12 w-full" />
        <span className="sr-only">{t('purchaseOutcome.payLoading')}</span>
      </div>
    );
    if (renderPaying) return renderPaying({ form, error: formError });
    return (
      <PurchasePaymentCard
        copy={copy}
        status={status}
        form={form}
        error={formError}
        onClose={() => {
          if (startPaying) actions.viewPurchases();
          else watch();
        }}
      />
    );
  };

  return (
    // Folga para a barra do topo e a de abas, que ficam por cima do conteúdo.
    <div ref={rootRef} className="scroll-mt-20 scroll-mb-28">
      {step === 'paying' ? (
        payment()
      ) : (
        <PurchaseOutcomeCard
          step={step}
          copy={copy}
          status={status}
          actions={actions}
          heading={heading}
          framed={framed}
          onRetryPayment={() => void openPayment()}
          onReload={refresh}
        />
      )}
    </div>
  );
}
