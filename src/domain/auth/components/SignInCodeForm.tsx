import { ShieldCheck } from 'lucide-react';
import { useId, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useCountdown } from '../../../shared/hooks/useCountdown';
import { CodeBoxesInput } from '../../../ui/components/CodeBoxesInput';
import { StatusText } from '../../../ui/components/StatusText';
import { TextButton } from '../../../ui/components/TextButton';
import { BUTTON_SECONDARY } from '../../../ui/styles/controls';
import type { SignInCodeRequest, SignInCodeResult } from '../types/auth';
import { getAuthErrorMessage } from './authErrorMapper';

const CODE_LENGTH = 6;
const RESEND_WAIT_MS = 60_000;

/** `again`: o que repetir quando a resposta não chegou; sem ele, o código foi recusado. */
interface Problem {
  text: string;
  again?: () => void;
}

/**
 * Os 6 números do e-mail (D56). Conferem sozinhos ao preencher; errado, a pessoa vê quantas tentativas
 * restam e pode pedir outro.
 */
export function SignInCodeForm({
  request,
  sentAt,
  confirm,
  resend,
  onDone,
  onChangeEmail,
}: {
  request: SignInCodeRequest;
  sentAt: number;
  confirm: (code: string) => Promise<SignInCodeResult>;
  /** Pede outro código para o mesmo e-mail; o anterior deixa de valer. */
  resend: () => Promise<void>;
  onDone: () => void;
  /** Sem ele, o e-mail é o da conta aberta e não muda. */
  onChangeEmail?: () => void;
}) {
  const { t } = useTranslation();
  const problemId = useId();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [resent, setResent] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  /** O código não vale mais: só pedindo outro. */
  const [spent, setSpent] = useState(false);
  const countdown = useCountdown(sentAt + RESEND_WAIT_MS);
  const wait = countdown && countdown.clock !== '0:00' ? countdown.clock : null;

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setProblem(null);
    setResent(false);
    try {
      await action();
    } catch (error: unknown) {
      setProblem({
        text: t(getAuthErrorMessage(error) || 'auth.errors.generic'),
        again: () => void run(action),
      });
    } finally {
      setBusy(false);
    }
  };

  const check = (value: string) =>
    run(async () => {
      const result = await confirm(value);
      if (result.status === 'ok') return onDone();
      setSpent(result.status !== 'wrong');
      setProblem({
        text:
          result.status === 'wrong'
            ? t('auth.code.wrong', { count: result.attemptsLeft })
            : t(`auth.code.${result.status}`),
      });
    });

  const sendAnother = () =>
    run(async () => {
      await resend();
      setCode('');
      setSpent(false);
      setResent(true);
    });

  return (
    <div className="flex flex-col gap-4">
      <div className="space-y-1.5">
        <h3 className="font-display text-heading font-bold text-ink">{t('auth.code.title')}</h3>
        <p className="break-words text-body text-ink-muted">
          <Trans
            i18nKey="auth.code.sent"
            values={{ email: request.email }}
            components={{ strong: <strong className="font-semibold text-ink" /> }}
          />
        </p>
      </div>
      <CodeBoxesInput
        length={CODE_LENGTH}
        alphabet="0123456789"
        inputMode="numeric"
        value={code}
        onChange={(next) => {
          setCode(next);
          setProblem(null);
        }}
        onComplete={(value) => void check(value)}
        label={t('auth.code.label')}
        boxLabel={(index) => t('auth.code.box', { index: index + 1 })}
        invalid={problem !== null && !problem.again}
        describedBy={problem ? problemId : undefined}
        disabled={busy || spent}
        autoFocusFirst
        wide
      />
      <div aria-live="polite" className="flex justify-center text-center empty:hidden">
        {busy && <p className="text-meta text-ink-muted">{t('auth.code.checking')}</p>}
        {resent && !busy && !problem && (
          <p className="text-meta text-ink-muted">{t('auth.code.resent')}</p>
        )}
      </div>
      {problem ? (
        <>
          <p id={problemId} role="alert" className="flex justify-center">
            <StatusText tone="danger">{problem.text}</StatusText>
          </p>
          <button
            type="button"
            onClick={problem.again ?? (() => void sendAnother())}
            disabled={busy}
            className={`${BUTTON_SECONDARY} w-full min-h-12`}
          >
            {t(problem.again ? 'common.retry' : 'auth.code.another')}
          </button>
        </>
      ) : (
        <p className="text-center text-meta text-ink-muted">
          {wait ? (
            t('auth.code.wait', { time: wait })
          ) : (
            <Trans
              i18nKey="auth.code.resend"
              components={{
                again: (
                  <button
                    type="button"
                    onClick={() => void sendAnother()}
                    disabled={busy}
                    className="min-h-11 rounded font-semibold text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/50"
                  />
                ),
              }}
            />
          )}
        </p>
      )}
      {onChangeEmail && (
        <div className="flex justify-center">
          <TextButton tone="accent" onClick={onChangeEmail}>
            {t('auth.code.changeEmail')}
          </TextButton>
        </div>
      )}
      <p className="mt-3 flex items-start gap-2.5 rounded-control border border-line bg-surface p-3 text-meta text-ink-muted">
        <ShieldCheck size={18} className="mt-px shrink-0 text-ink-muted" aria-hidden="true" />
        <span>{t('auth.code.safety')}</span>
      </p>
    </div>
  );
}
