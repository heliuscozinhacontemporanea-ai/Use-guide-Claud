import { useTranslation } from 'react-i18next';
import { SearchInput } from '../../../ui/components/SearchInput';

/** Campo da busca do app, já com o foco ao abrir. */
export function SearchField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <SearchInput
      value={value}
      onChange={onChange}
      label={t('search.fieldLabel')}
      placeholder={t('search.placeholder')}
      clearLabel={t('search.clear')}
      autoFocusOnOpen
    />
  );
}
