import { Copy, ExternalLink, QrCode } from 'lucide-react';
import { useId, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { cn } from '../../../../shared/utils/cn';
import { TextButton } from '../../../../ui/components/TextButton';
import { TOUCH_MEDIA_QUERY, useMediaQuery } from '../../../../ui/hooks/useMediaQuery';
import { BUTTON_SECONDARY } from '../../../../ui/styles/controls';
import { StaffAuthenticatorQrCode } from './StaffAuthenticatorQrCode';

/** "JBSWY3DPEHPK3PXP" → "JBSW Y3DP EHPK 3PXP", como os apps mostram a chave. */
function groupKey(key: string): string {
  return key.match(/.{1,4}/g)?.join(' ') ?? key;
}

/**
 * Como levar a chave do app autenticador (EN3). No celular, a pessoa não consegue escanear a própria
 * tela: o botão abre o endereço `otpauth://` direto no app, e o QR fica guardado para outro aparelho.
 */
export function StaffAuthenticatorTotpSetup({
  qrCodeUrl,
  secretKey,
}: {
  qrCodeUrl: string;
  secretKey: string;
}) {
  const { t } = useTranslation();
  const touch = useMediaQuery(TOUCH_MEDIA_QUERY);
  const [qrOpen, setQrOpen] = useState(false);
  const keyLabelId = useId();
  const qrId = useId();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(secretKey);
      toast.success(t('authenticator.copied'));
    } catch {
      // Sem permissão de área de transferência: a chave continua na tela, selecionável.
      toast.error(t('authenticator.copyFailed'));
    }
  };

  return (
    <>
      {touch && (
        // Sem o menu do toque longo (P24): no iPhone ele mostraria o endereço, que leva a chave.
        <a
          href={qrCodeUrl}
          className={cn(
            BUTTON_SECONDARY,
            'mt-4 w-full min-h-12 text-body inline-flex items-center justify-center gap-2 select-none [-webkit-touch-callout:none]'
          )}
        >
          <ExternalLink size={20} aria-hidden="true" className="shrink-0" />
          {t('authenticator.openApp')}
        </a>
      )}
      {(!touch || qrOpen) && (
        <div id={qrId}>
          <StaffAuthenticatorQrCode value={qrCodeUrl} label={t('authenticator.qrLabel')} />
        </div>
      )}
      <p id={keyLabelId} className="mt-4 mb-2 text-meta font-semibold text-ink-muted">
        {t('authenticator.keyLabel')}
      </p>
      <div
        role="group"
        aria-labelledby={keyLabelId}
        className="flex items-center gap-2 rounded-control border border-line bg-surface py-1 pl-3.5 pr-3"
      >
        <span className="min-w-0 flex-1 py-2 text-body font-semibold tracking-wide text-ink break-words select-all">
          {groupKey(secretKey)}
        </span>
        <TextButton
          tone="accent"
          aria-label={t('authenticator.copyKey')}
          onClick={() => void copy()}
          className="mx-0 shrink-0"
        >
          <Copy size={20} aria-hidden="true" />
          {t('authenticator.copy')}
        </TextButton>
      </div>
      <p className="mt-1.5 px-1 text-caption text-ink-muted">
        <Trans
          i18nKey="authenticator.keyType"
          components={{ b: <strong className="font-semibold text-ink" /> }}
        />
      </p>
      {touch && (
        <TextButton
          aria-expanded={qrOpen}
          aria-controls={qrOpen ? qrId : undefined}
          onClick={() => setQrOpen((open) => !open)}
          className="mt-2 text-left"
        >
          <QrCode size={20} aria-hidden="true" className="shrink-0" />
          {t(qrOpen ? 'authenticator.hideQr' : 'authenticator.showQr')}
        </TextButton>
      )}
    </>
  );
}
