import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ListError, ListLoading } from '../../../../ui/components/ListState';
import { SearchInput } from '../../../../ui/components/SearchInput';
import { useConsoleSearch } from '../../hooks/useConsoleSearch';
import { type ConsoleSearchForm, consoleSearchSchema } from '../../schemas/caseworkSchemas';
import { prefetchCaseworkPages } from '../useCaseworkConsoleStack';
import { SearchResults } from './SearchResults';

/**
 * Busca do console (D54, tela 6): só dado exato, e só ao enviar, porque buscar por dado de pessoa fica na
 * Auditoria. O que foi digitado não vai para o endereço nem para o registro (§7.5).
 */
export function SearchToolContent({ permissions }: { permissions: ReadonlySet<string> }) {
  const { t } = useTranslation();
  const hintId = useId();
  const search = useConsoleSearch();
  const form = useForm<ConsoleSearchForm>({
    resolver: zodResolver(consoleSearchSchema),
    defaultValues: { text: '' },
  });
  useEffect(prefetchCaseworkPages, []);

  return (
    <div className="max-w-md">
      <search>
        <form
          noValidate
          onSubmit={form.handleSubmit(({ text }, event) => {
            // Esconde o teclado para ver os resultados.
            event?.target.querySelector('input')?.blur();
            search.search(text);
          })}
        >
          <Controller
            control={form.control}
            name="text"
            render={({ field }) => (
              <SearchInput
                value={field.value}
                onChange={(value) => {
                  field.onChange(value);
                  if (!value) search.clear();
                }}
                label={t('tools.busca.name')}
                placeholder={t('casework.search.placeholder')}
                clearLabel={t('casework.search.clear')}
                maxLength={120}
                describedBy={hintId}
              />
            )}
          />
        </form>
      </search>
      <div aria-live="polite">
        {search.loading && !search.result && (
          <div className="mt-6">
            <ListLoading label={t('common.loading')} />
          </div>
        )}
        {search.error && (
          <div className="mt-6">
            <ListError
              message={t(`errors.${search.error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
              onRetry={() => search.search(search.text)}
            />
          </div>
        )}
        {search.result && (
          <SearchResults result={search.result} text={search.text} permissions={permissions} />
        )}
      </div>
      <p id={hintId} className="mt-4 px-1 text-meta text-ink-muted">
        {t('casework.search.hint')}
      </p>
    </div>
  );
}
