import { BatteryLow, Check, Flashlight, Keyboard, Wifi, WifiOff, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Z_INDEX } from '../../shared/constants/zIndex';
import { cn } from '../../shared/utils/cn';
import { useLowBattery } from '../hooks/useLowBattery';
import { useQrScanner } from '../hooks/useQrScanner';
import { useScreenWakeLock } from '../hooks/useScreenWakeLock';
import { useSheetPageHost } from '../layouts/stack/sheetPageHost';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../styles/controls';
import { CodeBoxesInput } from './CodeBoxesInput';
import { Dialog } from './Dialog';

/** Resultado de uma leitura: fica na tela até a equipe tocar em "Próximo". */
export interface GateOutcome {
  tone: 'success' | 'danger' | 'warn';
  headline: string;
  detail?: string;
  /** O que a pessoa na entrada pode fazer. */
  hint?: string;
}

export interface GateModeScreenProps {
  title: string;
  /** Ex.: "312 de 450 entraram". */
  stats?: string;
  online: boolean;
  codePrefix: string;
  codeLength: number;
  codeAlphabet: string;
  onQr: (token: string) => Promise<GateOutcome>;
  onCode: (code: string) => Promise<GateOutcome>;
  onClose: () => void;
}

// Mesmo recorte do leitor (useQrScanner): 80% do lado menor da área da câmera.
const FRAME_SIZE = 'min(80cqw, 80cqh)';

// Sem leitura por 8 s, o botão do código ganha destaque (D21).
const CODE_HINT_AFTER_MS = 8_000;

const OUTCOME_STYLE: Record<GateOutcome['tone'], string> = {
  success: 'bg-[#047857] text-[#ffffff]',
  danger: 'bg-[#be123c] text-[#ffffff]',
  warn: 'bg-[#f59e0b] text-[#0d0e10]',
};

function vibrate(tone: GateOutcome['tone']) {
  // O iPhone não vibra pelo navegador; no Android, curto no verde e duplo no vermelho.
  navigator.vibrate?.(tone === 'success' ? 120 : [90, 60, 90]);
}

/**
 * Modo portaria (D21): câmera sempre aberta, check-in a cada QR lido e tela verde ou vermelha até
 * "Próximo"; "Inserir código" sempre à mão. Tela escura fixa e acesa, com as economias do leitor.
 */
export function GateModeScreen({
  title,
  stats,
  online,
  codePrefix,
  codeLength,
  codeAlphabet,
  onQr,
  onCode,
  onClose,
}: GateModeScreenProps) {
  const { t } = useTranslation();
  const pageHost = useSheetPageHost();
  const [outcome, setOutcome] = useState<GateOutcome | null>(null);
  const [busy, setBusy] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [code, setCode] = useState('');
  const [codeHint, setCodeHint] = useState(false);
  const nextRef = useRef<HTMLButtonElement | null>(null);
  const lowBattery = useLowBattery(true);
  useScreenWakeLock(true);

  const show = useCallback((result: GateOutcome) => {
    vibrate(result.tone);
    setOutcome(result);
  }, []);

  const onDetected = useCallback(
    (token: string) => {
      setBusy(true);
      void onQr(token)
        .then(show)
        .catch(() => show({ tone: 'danger', headline: t('gateMode.failed') }))
        .finally(() => setBusy(false));
    },
    [onQr, show, t]
  );
  const scanner = useQrScanner(onDetected, {
    continuous: true,
    paused: busy || codeOpen || outcome !== null,
  });
  const { start, stop } = scanner;

  useEffect(() => {
    void start();
    return stop;
  }, [start, stop]);

  useEffect(() => {
    if (outcome) {
      nextRef.current?.focus();
      return;
    }
    setCodeHint(false);
    const timer = window.setTimeout(() => setCodeHint(true), CODE_HINT_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [outcome]);

  const submitCode = async () => {
    setBusy(true);
    try {
      const result = await onCode(code);
      setCodeOpen(false);
      setCode('');
      show(result);
    } catch {
      setCodeOpen(false);
      show({ tone: 'danger', headline: t('gateMode.failed') });
    } finally {
      setBusy(false);
    }
  };

  const screen = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="ug-force-dark fixed inset-0 bg-app text-ink flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
      style={{ zIndex: Z_INDEX.modalNested }}
    >
      <header className="flex items-center gap-3 px-4 py-3">
        <div className="flex-1 min-w-0">
          <p className="text-body font-semibold truncate">{title}</p>
          <p className="text-meta text-ink-muted flex items-center gap-1.5">
            {online ? (
              <Wifi size={16} aria-hidden="true" />
            ) : (
              <WifiOff size={16} className="text-warn" aria-hidden="true" />
            )}
            <span>{t(online ? 'gateMode.online' : 'gateMode.offline')}</span>
            {stats && <span>· {stats}</span>}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('gateMode.close')}
          className="press w-11 h-11 rounded-control bg-surface flex items-center justify-center focus-visible:ring-2 focus-visible:ring-teal-400/50"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>

      {lowBattery && (
        <p className="mx-4 mb-2 px-3 py-2 rounded-control bg-warn-soft text-warn text-meta flex items-center gap-2">
          <BatteryLow size={16} aria-hidden="true" />
          {t('gateMode.lowBattery')}
        </p>
      )}

      <div
        className="relative flex-1 min-h-0 mx-4 rounded-sheet overflow-hidden bg-surface"
        style={{ containerType: 'size' }}
      >
        <video
          ref={scanner.videoRef}
          muted
          playsInline
          className={cn(
            'absolute inset-0 w-full h-full object-cover',
            scanner.state !== 'scanning' && 'invisible'
          )}
        />
        {scanner.state === 'scanning' && (
          // Moldura quadrada do tamanho que o leitor recorta (80% do lado menor); fora dela, desfoque.
          <div
            className="absolute inset-0 grid pointer-events-none"
            style={{
              gridTemplateColumns: `1fr ${FRAME_SIZE} 1fr`,
              gridTemplateRows: `1fr ${FRAME_SIZE} 1fr`,
            }}
            aria-hidden="true"
          >
            {[0, 1, 2, 3, 5, 6, 7, 8].map((cell) => (
              <div
                key={cell}
                className="backdrop-blur-md bg-[#000000]/40"
                style={{ gridRow: Math.floor(cell / 3) + 1, gridColumn: (cell % 3) + 1 }}
              />
            ))}
            <div className="relative row-start-2 col-start-2 rounded-card border-2 border-accent overflow-hidden">
              <span className="absolute inset-x-3 h-0.5 rounded-full bg-accent shadow-[0_0_12px_2px] shadow-accent/70 animate-scan-line motion-reduce:animate-none motion-reduce:top-1/2" />
            </div>
          </div>
        )}
        {scanner.state === 'scanning' && (
          <p className="absolute bottom-3 inset-x-3 text-center text-meta text-ink">
            {t('gateMode.aim')}
          </p>
        )}
        {scanner.state !== 'scanning' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
            <p className="text-body text-ink">
              {t(
                scanner.state === 'standby'
                  ? 'gateMode.standby'
                  : scanner.state === 'denied'
                    ? 'gateMode.cameraDenied'
                    : scanner.state === 'unsupported'
                      ? 'gateMode.unsupported'
                      : 'gateMode.opening'
              )}
            </p>
            {(scanner.state === 'standby' || scanner.state === 'idle') && (
              <button type="button" onClick={() => void start()} className={BUTTON_PRIMARY}>
                {t('gateMode.resume')}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 p-4">
        <button
          type="button"
          onClick={() => setCodeOpen(true)}
          className={cn(
            BUTTON_SECONDARY,
            'flex-1 inline-flex items-center justify-center gap-2',
            codeHint && 'border-accent-line bg-accent-soft text-accent'
          )}
        >
          <Keyboard size={20} aria-hidden="true" />
          {t('gateMode.enterCode')}
        </button>
        {scanner.torchAvailable && (
          <button
            type="button"
            onClick={() => void scanner.toggleTorch()}
            aria-pressed={scanner.torchOn}
            aria-label={t('gateMode.torch')}
            className={cn(
              'press w-12 h-12 rounded-control flex items-center justify-center focus-visible:ring-2 focus-visible:ring-teal-400/50',
              scanner.torchOn ? 'bg-ink text-app' : 'bg-surface text-ink'
            )}
          >
            <Flashlight size={20} aria-hidden="true" />
          </button>
        )}
      </div>

      {outcome && (
        <div
          role="alert"
          className={cn(
            'absolute inset-0 flex flex-col p-6 pt-[calc(env(safe-area-inset-top)+24px)] pb-[calc(env(safe-area-inset-bottom)+24px)]',
            OUTCOME_STYLE[outcome.tone]
          )}
        >
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-4">
            {outcome.tone === 'success' ? (
              <Check size={56} strokeWidth={3} aria-hidden="true" />
            ) : (
              <X size={56} strokeWidth={3} aria-hidden="true" />
            )}
            <p className="text-display font-display font-bold leading-tight">{outcome.headline}</p>
            {outcome.detail && <p className="text-title leading-snug">{outcome.detail}</p>}
            {outcome.hint && <p className="text-body leading-snug">{outcome.hint}</p>}
          </div>
          <div className="space-y-3">
            <button
              ref={nextRef}
              type="button"
              onClick={() => setOutcome(null)}
              className="press w-full min-h-14 rounded-card bg-[#ffffff] text-[#0d0e10] text-title font-bold focus-visible:ring-4 focus-visible:ring-[#ffffff]/50"
            >
              {t('gateMode.next')}
            </button>
            {outcome.tone !== 'success' && (
              <button
                type="button"
                onClick={() => {
                  setOutcome(null);
                  setCodeOpen(true);
                }}
                className="press w-full min-h-12 rounded-card border-2 border-current text-body font-semibold"
              >
                {t('gateMode.enterCode')}
              </button>
            )}
          </div>
        </div>
      )}

      {codeOpen && (
        <Dialog
          size="full"
          open
          nested
          onOpenChange={(open) => !open && setCodeOpen(false)}
          title={t('gateMode.codeTitle')}
          className="ug-force-dark"
        >
          <form
            className="space-y-5"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void submitCode();
            }}
          >
            <CodeBoxesInput
              prefix={codePrefix}
              length={codeLength}
              alphabet={codeAlphabet}
              value={code}
              onChange={setCode}
              label={t('gateMode.codeLabel')}
              boxLabel={(index) => t('gateMode.character', { n: index + 1, total: codeLength })}
              disabled={busy}
            />
            <button
              type="submit"
              disabled={busy || code.length !== codeLength}
              className={`${BUTTON_PRIMARY} w-full`}
            >
              {t('gateMode.confirmCode')}
            </button>
          </form>
        </Dialog>
      )}
    </div>
  );
  // Aberta de uma página de folha (D38), a tela cheia ficaria presa dentro dela, sob a barra do topo.
  // Numa folha comum fica dentro dela, onde o foco e o toque continuam liberados.
  return pageHost ? createPortal(screen, document.body) : screen;
}
