import type { TranslatedTextView } from '../../../shared/utils/localizedText';
import { TranslatedText } from '../TranslatedText';

/** O que a compra oferece, com o texto que valia na hora de comprar (D57). */
export function PurchasedDetails({ title, text }: { title: string; text: TranslatedTextView }) {
  return (
    <section className="space-y-1 rounded-card border border-sheet-card-line bg-sheet-card p-4">
      <h4 className="break-words text-body font-semibold text-ink">{title}</h4>
      <TranslatedText text={text} className="text-ink-muted" />
    </section>
  );
}
