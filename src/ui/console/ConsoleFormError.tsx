import { useTranslation } from 'react-i18next';

/**
 * Erro do envio, traduzido pelo código em `errors.*` (AGENTS.md §12.5), ou um aviso da própria tela
 * pela chave (`textKey`, ex.: e-mail ainda não confirmado).
 */
export function ConsoleFormError({ code, textKey }: { code: string | null; textKey?: string }) {
  const { t } = useTranslation();
  if (!code && !textKey) return null;
  const text = textKey
    ? t(textKey)
    : t(`errors.${code}`, { defaultValue: t('errors.INTERNAL_ERROR') });
  return (
    <p
      role="alert"
      className="mt-4 rounded-control border border-danger-line bg-danger-soft p-3 text-center text-meta text-danger"
    >
      {text}
    </p>
  );
}
