import { ChevronDown } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../shared/utils/cn';
import type { TranslatedTextView } from '../../../shared/utils/localizedText';
import { TranslatedText } from '../TranslatedText';

/** "Detalhes" de um lote ou oferta: abre ali mesmo o que a compra oferece (D57). */
export function OfferDetails({ name, text }: { name: string; text: TranslatedTextView }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const action = t(open ? 'checkout.details.hide' : 'checkout.details.show');
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={t('checkout.details.label', { action, name })}
        onClick={() => setOpen((current) => !current)}
        className="press inline-flex min-h-11 items-center gap-1 rounded-control text-control font-semibold text-accent focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
      >
        {action}
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={cn('transition-transform motion-reduce:transition-none', open && 'rotate-180')}
        />
      </button>
      {open && (
        <div id={panelId} className="border-t border-line pt-3">
          <TranslatedText text={text} />
        </div>
      )}
    </div>
  );
}
