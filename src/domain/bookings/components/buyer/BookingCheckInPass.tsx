import { Lock, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatBusinessDateTime } from '../../../../shared/utils/businessDateTime';
import { placeTimeSuffix } from '../../../../shared/utils/placeTime';
import { TextButton } from '../../../../ui/components/TextButton';
import { useBookingCheckInPass } from '../../hooks/useBookingCheckInPass';
import type { BookingSummary } from '../../types/bookings';
import { checkInPrefix } from '../../utils/checkInPrefix';
import { canEditUnitName, unitLabel } from '../../utils/unitLabel';
import { EntryQrImage } from './EntryQrImage';
import { ParticipantNameDialog } from './ParticipantNameDialog';
import { UnitPicker } from './UnitPicker';

/**
 * Código de check-in ou entrada de cada pessoa ou grupo da reserva (D20). O código só existe no
 * dia do serviço e é dito pessoalmente; o aviso contra golpe fica sempre junto.
 */
export function BookingCheckInPass({ booking }: { booking: BookingSummary }) {
  const { t, i18n } = useTranslation();
  const { data, loading, error, reload, saveName } = useBookingCheckInPass(booking, true);
  const [selected, setSelected] = useState(0);
  const [editing, setEditing] = useState(false);
  const entry = booking.kind === 'private_entry';
  // Prazos e horários do serviço na hora do lugar (D28), com o lugar para quem está em outro fuso.
  const place = {
    timeZone: booking.offer.timeZone ?? undefined,
    city: booking.offer.city ?? undefined,
  };
  const date = (iso: string) =>
    formatBusinessDateTime(iso, i18n.language, place.timeZone) + placeTimeSuffix(t, place, iso);

  if (loading && !data) {
    return (
      <div className="h-16 rounded-card bg-ink/[0.04] animate-pulse motion-reduce:animate-none" />
    );
  }
  if (error) {
    return (
      <div className="flex items-center justify-between gap-2 text-meta text-ink-muted">
        <span>{t('serviceProof.pass.loadError')}</span>
        <TextButton tone="accent" onClick={() => void reload()}>
          {t('serviceProof.pass.retry')}
        </TextButton>
      </div>
    );
  }
  const pass = data?.passes.find((item) => item.unit === selected) ?? data?.passes[0];
  if (!data || !pass) return null;
  const total = data.passes.length;
  const label = unitLabel(t, booking, pass.unit, pass.name);
  const editable = canEditUnitName(booking, pass, new Date());
  const title = `${t(entry ? 'serviceProof.pass.entryTitle' : 'serviceProof.pass.codeTitle')}${
    total > 1 ? ` · ${t('serviceProof.pass.unitOf', { n: pass.unit + 1, total })}` : ''
  }`;

  return (
    <div className="space-y-3">
      {total > 1 && (
        <UnitPicker
          units={data.passes.map((item) => ({
            unit: item.unit,
            label: unitLabel(t, booking, item.unit, item.name),
            used: Boolean(item.checkedInAt),
          }))}
          selected={pass.unit}
          onSelect={setSelected}
        />
      )}
      {booking.sellingUnit === 'group' && booking.groupMaxPeople && (
        <p className="px-1 text-meta text-ink-muted">
          {t('serviceProof.units.group', { max: booking.groupMaxPeople })}
        </p>
      )}

      {booking.requiresParticipantNames && (
        <div className="flex items-center justify-between gap-2 min-h-11">
          <p className="text-body font-semibold text-ink truncate">{label}</p>
          {editable ? (
            <TextButton tone="accent" onClick={() => setEditing(true)}>
              {t(pass.name ? 'serviceProof.pass.changeName' : 'serviceProof.pass.addName')}
            </TextButton>
          ) : (
            pass.nameChanged && (
              <span className="text-caption text-ink-muted">
                {t('serviceProof.pass.nameLocked')}
              </span>
            )
          )}
        </div>
      )}

      {pass.checkedInAt ? (
        <p className="text-meta text-success">
          {t('serviceProof.pass.checkedIn', { date: date(pass.checkedInAt) })}
        </p>
      ) : !pass.code ? (
        <div className="rounded-card bg-surface border border-line p-4 space-y-1">
          <p className="flex items-center gap-2 text-body font-semibold text-ink">
            <Lock size={18} aria-hidden="true" className="shrink-0" />
            {title}
          </p>
          <p className="text-control text-ink-muted">
            {t('serviceProof.pass.notYet', { date: date(data.visibleFrom) })}
          </p>
        </div>
      ) : (
        <>
          {entry && pass.qrToken && (
            <EntryQrImage value={pass.qrToken} alt={t('serviceProof.pass.qrAlt')} />
          )}
          <div className="rounded-card bg-surface border border-line p-4 text-center space-y-1">
            <p className="flex items-center justify-center gap-2 text-meta text-ink-muted">
              <Lock size={16} aria-hidden="true" className="shrink-0" />
              {title}
            </p>
            <p
              className="font-display text-display font-bold tabular-nums text-ink select-all break-all"
              aria-label={t('serviceProof.pass.copyLabel', { code: pass.code.split('').join(' ') })}
            >
              {checkInPrefix(booking.kind)}:{pass.code}
            </p>
            <p className="text-meta text-ink-muted">
              {t(entry ? 'serviceProof.pass.entryHint' : 'serviceProof.pass.codeHint')}
            </p>
          </div>
          <p className="flex items-start gap-2 rounded-card border border-warn-line bg-warn-soft p-3 text-meta text-warn">
            <ShieldAlert size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
            {t(entry ? 'serviceProof.pass.entryWarning' : 'serviceProof.pass.warning')}
          </p>
        </>
      )}

      {editing && (
        <ParticipantNameDialog
          initialName={pass.name ?? ''}
          onClose={() => setEditing(false)}
          onSave={(name) => saveName(pass.unit, name)}
        />
      )}
    </div>
  );
}
