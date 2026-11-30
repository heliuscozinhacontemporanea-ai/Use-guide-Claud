import { useTranslation } from 'react-i18next';
import { BUTTON_PRIMARY } from '../../../ui/styles/controls';
import { Dialog } from '../../../ui/components/Dialog';

/** Por que o anúncio está ali (D37 item 11): pagamento identificado, sem mexer na ordem dos outros. */
export function SponsoredInfoSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  return (
    <Dialog
      size="half"
      open={open}
      onOpenChange={onOpenChange}
      title={t('explore.card.sponsoredTitle')}
    >
      <p className="text-body text-ink-muted">{t('explore.card.sponsoredBody')}</p>
      {/* Meia folha (D38): a ação fica no pé. */}
      <div className="mt-auto pt-5">
        <button
          type="button"
          className={`${BUTTON_PRIMARY} w-full`}
          onClick={() => onOpenChange(false)}
        >
          {t('explore.card.sponsoredOk')}
        </button>
      </div>
    </Dialog>
  );
}
