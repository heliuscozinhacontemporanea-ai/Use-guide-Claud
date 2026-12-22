import { QrCode, Send, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { placeTimeSuffix } from '../../../../shared/utils/placeTime';
import { PLATFORM_TIME_ZONE } from '../../../../shared/utils/timeZones';
import { ConfirmDialog, type ConfirmDialogData } from '../../../../ui/components/ConfirmDialog';
import { EmailText } from '../../../../ui/components/EmailText';
import { GlassCard } from '../../../../ui/components/GlassCard';
import { TextButton } from '../../../../ui/components/TextButton';
import { BUTTON_SECONDARY } from '../../../../ui/styles/controls';
import type { TicketQrPreview } from '../../hooks/useTicketWalletActions';
import type { Ticket } from '../../types/ticketing';
import { TICKET_CODE_PREFIX } from '../../utils/ticketCode';

interface WalletTicketCardProps {
  ticket: Ticket;
  qr?: TicketQrPreview;
  canTransfer: boolean;
  busy: boolean;
  onShowQr: () => void;
  onSwapQr: () => void;
  onTransfer: () => void;
}

const ACTION = cn(BUTTON_SECONDARY, 'flex-1 inline-flex items-center justify-center gap-1.5');

export function WalletTicketCard({
  ticket,
  qr,
  canTransfer,
  busy,
  onShowQr,
  onSwapQr,
  onTransfer,
}: WalletTicketCardProps) {
  const { t, i18n } = useTranslation();
  const [confirm, setConfirm] = useState<ConfirmDialogData | null>(null);
  const startsAt = ticket.eventSnapshot?.startsAt;
  // Sessão e liberação do código na hora do lugar do evento (D28); o prazo do link de transferência,
  // que a pessoa usa agora, no relógio do aparelho.
  const place = ticket.eventSnapshot;
  const formatDate = (iso: string, timeZone?: string) =>
    new Intl.DateTimeFormat(i18n.language, {
      timeZone,
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  return (
    <GlassCard className="p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-meta font-semibold text-accent">
            {ticket.courtesyId
              ? t('courtesy.wallet.label')
              : ticket.ticketTypeSnapshot?.name || t('ticketCheckout.issued.defaultType')}
          </p>
          <h4 className="text-body font-semibold text-ink break-words">
            {ticket.eventSnapshot?.title || ticket.holderName}
          </h4>
          <p className="text-meta text-ink-muted break-words">
            <Trans
              i18nKey="ticketWallet.holderLine"
              values={{ name: ticket.holderName }}
              components={{ email: <EmailText email={ticket.holderEmail} /> }}
            />
          </p>
          {startsAt && (
            <p className="text-meta text-ink-muted mt-0.5">
              {t('ticketWallet.session', {
                date:
                  formatDate(startsAt, place?.timeZone ?? PLATFORM_TIME_ZONE) +
                  placeTimeSuffix(t, place, startsAt),
              })}
            </p>
          )}
        </div>
        <span
          className={cn(
            'px-2.5 py-1 rounded-full text-caption font-semibold shrink-0',
            ticket.status === 'issued'
              ? 'bg-accent-soft text-accent'
              : ticket.status === 'checked_in'
                ? 'bg-success-soft text-success'
                : 'bg-ink/[0.06] text-ink-muted'
          )}
        >
          {t(`ticketWallet.ticketStatus.${ticket.status}`, { defaultValue: ticket.status })}
        </span>
      </div>

      {ticket.courtesyId && ticket.status === 'issued' && (
        <p className="text-meta text-ink-muted">{t('courtesy.wallet.personal')}</p>
      )}
      {ticket.transferLinkExpiresAt && new Date(ticket.transferLinkExpiresAt) > new Date() && (
        <p className="text-meta text-warn">
          {t('username.transfer.link.pending', { time: formatDate(ticket.transferLinkExpiresAt) })}
        </p>
      )}
      {qr && (
        <div className="space-y-3">
          <div className="mx-auto w-full max-w-[240px] aspect-square rounded-control bg-white p-3">
            <img
              src={qr.dataUrl}
              width={240}
              height={240}
              alt={t('ticketCheckout.issued.qrAlt', { id: ticket.id.slice(0, 8) })}
              className="w-full h-full"
            />
          </div>
          {qr.code ? (
            <>
              <p
                className="text-center font-display text-[26px] font-bold tracking-[0.12em] tabular-nums text-ink select-all break-all"
                aria-label={t('ticketWallet.code.label', { code: qr.code.split('').join(' ') })}
              >
                {TICKET_CODE_PREFIX}:{qr.code}
              </p>
              <p className="text-meta text-ink-muted text-center">{t('ticketWallet.code.hint')}</p>
              <p className="flex items-start gap-2 text-meta text-warn">
                <ShieldAlert size={16} className="shrink-0 mt-px" aria-hidden="true" />
                {t('ticketWallet.code.warning')}
              </p>
            </>
          ) : (
            qr.codeVisibleFrom && (
              <p className="text-meta text-ink-muted text-center">
                {t('ticketWallet.code.notYet', {
                  date: formatDate(qr.codeVisibleFrom, place?.timeZone ?? PLATFORM_TIME_ZONE),
                })}
              </p>
            )
          )}
        </div>
      )}

      {(ticket.status === 'issued' || canTransfer) && (
        <div className="flex items-center gap-2 pt-2 border-t border-line flex-wrap">
          {ticket.status === 'issued' && (
            <button type="button" disabled={busy} onClick={onShowQr} className={ACTION}>
              <QrCode size={16} aria-hidden="true" />
              {t('ticketWallet.actions.showQr')}
            </button>
          )}
          {canTransfer && (
            <button type="button" onClick={onTransfer} className={ACTION}>
              <Send size={16} aria-hidden="true" />
              {t(
                ticket.receivedFrom
                  ? 'ticketWallet.actions.return'
                  : 'ticketWallet.actions.transfer'
              )}
            </button>
          )}
        </div>
      )}
      {ticket.status === 'issued' && !ticket.qrSwappedAt && (
        <div className="flex justify-center">
          <TextButton
            tone="ink"
            disabled={busy}
            onClick={() =>
              setConfirm({
                title: t('ticketWallet.swap.title'),
                message: t('ticketWallet.swap.message'),
                confirmLabel: t('ticketWallet.swap.confirm'),
                cancelLabel: t('common.cancel'),
                tone: 'danger',
                onCancel: () => setConfirm(null),
                onConfirm: () => {
                  setConfirm(null);
                  onSwapQr();
                },
              })
            }
          >
            {t('ticketWallet.swap.action')}
          </TextButton>
        </div>
      )}
      <ConfirmDialog data={confirm} />
    </GlassCard>
  );
}
