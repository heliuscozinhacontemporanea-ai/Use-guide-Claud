import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  isFinalOutcome,
  type PaymentOutcome,
  type PaymentOutcomeState,
  type PurchasePaymentStatus,
  usePaymentOutcome,
} from '../../../shared/hooks/usePaymentOutcome';
import type {
  PayPurchaseInput,
  PayPurchaseResult,
  PurchaseCheckout,
  PurchasePayment,
} from '../../../shared/utils/purchaseCheckout';
import { TextButton } from '../TextButton';
import { PurchaseHoldNote } from './PurchaseHoldNote';
import {
  type PurchaseCopy,
  type PurchaseOutcomeActions,
  PurchaseOutcomeCard,
  type PurchaseOutcomeStep,
} from './PurchaseOutcomeCard';
import { PurchasePaymentLoading } from './PurchasePaymentLoading';

/** Como o domínio que vendeu consulta e retoma o pagamento. As funções precisam ser estáveis. */
export interface PurchasePaymentSource {
  load: () => Promise<PurchasePaymentStatus>;
  /** O resumo da mesma compra, para pagar de novo; `null` quando já não há o que pagar. */
  resume: () => Promise<PurchasePayment | null>;
  /** Cobra pela forma escolhida (D57). */
  pay: (input: PayPurchaseInput) => Promise<PayPurchaseResult>;
  /** Devolve a vaga para a venda sem esperar a rotina. */
  expire: () => Promise<unknown>;
  /** O Stripe avisou o navegador; adianta a confirmação, que continua sendo do webhook. */
  settle?: (paymentIntentId?: string) => void;
}

/** O formulário de pagar, do domínio de pagamento; quem o monta é a composição. */
export interface PurchasePaymentFormProps {
  checkout: PurchaseCheckout;
  /** Fim da reserva no relógio do aparelho. */
  deadlineAt: number | null;
  /** Linha em cima do botão: por quanto tempo a compra fica guardada e o que deu errado. */
  payNote: ReactNode;
  pay: PurchasePaymentSource['pay'];
  onSucceeded: (paymentIntentId?: string) => void;
  /** Vazio limpa o aviso anterior. */
  onFailed: (message: string | null) => void;
}

export type RenderPurchasePayment = (props: PurchasePaymentFormProps) => ReactNode;

interface PurchaseOutcomeViewProps {
  copy: PurchaseCopy;
  source: PurchasePaymentSource;
  actions: PurchaseOutcomeActions;
  renderPayment: RenderPurchasePayment;
  /** Começa pelo formulário: compra recém-criada ou "Pagar" em Compras. */
  startPaying?: boolean;
  /** Cobrança que já veio com a criação da compra. */
  initialPayment?: PurchasePayment;
  /** Pagando agora ou mostrando o resultado: quem abriu a página troca o título dela. */
  onPayingChange?: (paying: boolean) => void;
  heading?: 'h1' | 'h2';
  /** A compra chegou ao fim (paga, vencida ou encerrada): não há passo para voltar. */
  onFinal?: (outcome: PaymentOutcome) => void;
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
  renderPayment,
  startPaying = false,
  initialPayment,
  onPayingChange,
  heading = 'h2',
  onFinal,
}: PurchaseOutcomeViewProps) {
  const { t } = useTranslation();
  const [payment, setPayment] = useState(initialPayment ?? null);
  const [opening, setOpening] = useState(startPaying && !initialPayment);
  const [payFailed, setPayFailed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const outcome = usePaymentOutcome(source.load, { paying: payment !== null });
  const { status, deadlineAt, refresh } = outcome;
  const final = isFinalOutcome(status?.outcome);
  const paying = !final && (opening || payment !== null);

  const step = paying ? 'paying' : stepOf(outcome, payFailed);

  // No meio de outra tela, a troca de tamanho deixava o título fora da vista.
  const rootRef = useRef<HTMLDivElement>(null);
  const embedded = heading === 'h2';
  // biome-ignore lint/correctness/useExhaustiveDependencies: a rolagem acompanha a troca de situação.
  useEffect(() => {
    if (embedded) rootRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [embedded, step]);

  const tellPaying = useEffectEvent((value: boolean) => onPayingChange?.(value));
  useEffect(() => tellPaying(paying), [paying]);

  const openPayment = async () => {
    setPayFailed(false);
    setFormError(null);
    setOpening(true);
    try {
      const resumed = await source.resume();
      if (resumed) setPayment(resumed);
      else refresh();
    } catch {
      setPayFailed(true);
      refresh();
    } finally {
      setOpening(false);
    }
  };

  const watch = () => {
    setPayment(null);
    setFormError(null);
    refresh();
  };

  // O botão "Tentar de novo" some ao abrir o formulário: o foco segue para a compra, sem se perder.
  const payRef = useRef<HTMLDivElement>(null);
  const retried = useRef(false);
  useEffect(() => {
    if (payment && retried.current) payRef.current?.focus({ preventScroll: true });
    retried.current = false;
  }, [payment]);

  const startedRef = useRef(false);
  const start = useEffectEvent(() => void openPayment());
  useEffect(() => {
    if (!startPaying || initialPayment || startedRef.current) return;
    startedRef.current = true;
    start();
  }, [startPaying, initialPayment]);

  // Acabou o prazo com o formulário aberto: o servidor diz se venceu ou se há um pagamento a caminho.
  const onDeadline = useEffectEvent(watch);
  const hasForm = payment !== null;
  useEffect(() => {
    if (!hasForm || deadlineAt === null) return;
    const timer = setTimeout(onDeadline, Math.max(deadlineAt - Date.now(), 0));
    return () => clearTimeout(timer);
  }, [hasForm, deadlineAt]);

  const release = useEffectEvent(() => void source.expire().catch(() => undefined));
  const leave = useEffectEvent(() => actions.viewPurchases({ leaving: true }));
  const current = status?.outcome;
  const finish = useEffectEvent((outcome: PaymentOutcome) => onFinal?.(outcome));
  useEffect(() => {
    if (current && isFinalOutcome(current)) finish(current);
    if (current === 'expired') release();
    // Reembolsada, cancelada ou contestada: a situação completa está em Compras.
    if (current === 'closed') leave();
  }, [current]);

  return (
    // Folga para a barra do topo e a de abas, que ficam por cima do conteúdo.
    <div ref={rootRef} className="flex flex-1 flex-col scroll-mt-20 scroll-mb-28">
      {step === 'paying' ? (
        <div
          ref={payRef}
          tabIndex={-1}
          role="group"
          aria-label={t('checkout.payTitle')}
          className="flex flex-1 flex-col gap-4 outline-none"
        >
          {!embedded && (
            <h1 className="text-heading font-display font-bold text-ink">
              {t('checkout.payTitle')}
            </h1>
          )}
          {payment ? (
            <>
              {renderPayment({
                checkout: payment.checkout,
                deadlineAt,
                pay: source.pay,
                payNote: <PurchaseHoldNote copy={copy} deadlineAt={deadlineAt} error={formError} />,
                onSucceeded: (paymentIntentId) => {
                  source.settle?.(paymentIntentId);
                  watch();
                },
                onFailed: setFormError,
              })}
              {/* Fora da página "Pagar" (a volta do banco), não há `<` para sair do formulário. */}
              {!embedded && (
                <div className="flex justify-center">
                  <TextButton onClick={watch}>{t('purchaseOutcome.close')}</TextButton>
                </div>
              )}
            </>
          ) : (
            <PurchasePaymentLoading />
          )}
        </div>
      ) : (
        <PurchaseOutcomeCard
          step={step}
          copy={copy}
          status={status}
          actions={actions}
          heading={heading}
          onRetryPayment={() => {
            retried.current = true;
            void openPayment();
          }}
          onReload={refresh}
        />
      )}
    </div>
  );
}
