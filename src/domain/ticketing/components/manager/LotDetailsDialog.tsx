import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { readTranslatedText } from '../../../../shared/utils/localizedText';
import { Dialog } from '../../../../ui/components/Dialog';
import { SaleDetailsField } from '../../../../ui/components/sales/SaleDetailsField';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import type { TicketType } from '../../types/ticketing';
import { ticketErrorText } from '../../utils/ticketErrorText';

/** Muda o que um lote que já existe oferece (D57); quem já comprou fica com o texto da compra. */
export function LotDetailsDialog({
  lot,
  onClose,
  onSave,
}: {
  lot: TicketType | null;
  onClose: () => void;
  onSave: (lotId: string, text: string) => Promise<void>;
}) {
  const { t, i18n } = useTranslation();
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setText(lot?.description ? readTranslatedText(lot.description, i18n.language).text : '');
    setError(null);
  }, [lot, i18n.language]);

  if (!lot) return null;

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave(lot.id, text);
      onClose();
    } catch (err) {
      setError(ticketErrorText(err, t('ticketLots.updateError'), i18n.language));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog size="full" open onOpenChange={(open) => !open && onClose()} title={lot.name}>
      <div className="space-y-4">
        <SaleDetailsField
          label={t('salesPolicy.details.lotLabel')}
          value={text}
          onChange={setText}
          saved={lot.description}
          error={error}
        />
        <button
          type="button"
          onClick={() => void save()}
          disabled={saving}
          className={`${BUTTON_PRIMARY} w-full`}
        >
          {t(saving ? 'ticketLots.detailsSaving' : 'ticketLots.detailsSave')}
        </button>
      </div>
    </Dialog>
  );
}
