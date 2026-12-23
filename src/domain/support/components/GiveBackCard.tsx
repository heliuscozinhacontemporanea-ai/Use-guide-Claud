import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatBusinessDateTime } from '../../../shared/utils/businessDateTime';
import { cn } from '../../../shared/utils/cn';
import { ConfirmDialog, type ConfirmDialogData } from '../../../ui/components/ConfirmDialog';
import { BUTTON_PRIMARY } from '../../../ui/styles/controls';

/** Quem recebeu o ingresso devolve, ou responde na conversa, até o prazo (D54, decisão 4). */
export function GiveBackCard({
  dueAt,
  timeZone,
  busy,
  onGiveBack,
}: {
  dueAt: string;
  timeZone?: string;
  busy: boolean;
  onGiveBack: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [confirm, setConfirm] = useState<ConfirmDialogData | null>(null);
  return (
    <section className="space-y-3 rounded-card border border-warn-line bg-warn-soft p-4">
      <div className="space-y-1">
        <h4 className="text-body font-semibold text-ink">{t('supportCases.giveBack.title')}</h4>
        <p className="text-control text-ink-muted">
          {t('supportCases.giveBack.text', {
            date: formatBusinessDateTime(dueAt, i18n.language, timeZone),
          })}
        </p>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={() =>
          setConfirm({
            title: t('supportCases.giveBack.confirmTitle'),
            message: t('supportCases.giveBack.confirmText'),
            confirmLabel: t('supportCases.giveBack.confirm'),
            cancelLabel: t('common.cancel'),
            onCancel: () => setConfirm(null),
            onConfirm: () => {
              setConfirm(null);
              onGiveBack();
            },
          })
        }
        className={cn(BUTTON_PRIMARY, 'w-full')}
      >
        {t('supportCases.giveBack.action')}
      </button>
      <ConfirmDialog data={confirm} />
    </section>
  );
}
