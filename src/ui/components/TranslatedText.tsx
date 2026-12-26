import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../shared/utils/cn';
import { readTranslatedText, type TranslatedTextView } from '../../shared/utils/localizedText';

/** Texto escrito por quem vende, no idioma da tela, com o aviso da tradução automática (AGENTS.md §12.6). */
export function TranslatedText({
  text,
  className,
}: {
  text: TranslatedTextView;
  className?: string;
}) {
  const { t, i18n } = useTranslation();
  const [original, setOriginal] = useState(false);
  const read = readTranslatedText(text, i18n.language);
  const translated = read.state === 'translated';
  return (
    <div className="space-y-1">
      <p
        lang={original || read.state === 'untranslated' ? text.source.locale : undefined}
        className={cn('whitespace-pre-line break-words text-control', className)}
      >
        {original ? text.source.text : read.text}
      </p>
      {read.state !== 'original' && (
        <p className="flex flex-wrap items-center gap-x-1.5 text-meta text-ink-muted">
          <span>
            {t(translated ? 'checkout.details.translated' : 'checkout.details.untranslated')}
          </span>
          {translated && (
            <button
              type="button"
              onClick={() => setOriginal((current) => !current)}
              className="press min-h-11 rounded-control font-semibold text-accent focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
            >
              {t(original ? 'checkout.details.seeTranslation' : 'checkout.details.seeOriginal')}
            </button>
          )}
        </p>
      )}
    </div>
  );
}
