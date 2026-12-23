import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { type Theme, useTheme } from '../../../../shared/context/ThemeContext';
import { chooseConsoleLocale } from '../../../../shared/i18n/consoleI18n';
import { type Locale, normalizeLocale, SUPPORTED_LOCALES } from '../../../../shared/i18n/locale';
import { ChoiceChips } from '../../../../ui/console/ChoiceChips';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';

const THEMES: readonly Theme[] = ['dark', 'light', 'system'];

/**
 * EN6 › Idioma e tema: vale na hora, sem salvar. O idioma escolhido aqui fica gravado neste aparelho
 * (D10); o tema também.
 */
export function StaffAccountPreferencesPage() {
  const { t, i18n } = useTranslation();
  const { theme, setTheme } = useTheme();
  const active = normalizeLocale(i18n.language) ?? 'pt-BR';

  const chooseLocale = (locale: Locale) => {
    chooseConsoleLocale(locale).catch(() => toast.error(t('errors.NETWORK')));
  };

  return (
    <ConsoleScreen>
      <ChoiceChips
        legend={t('account.language')}
        options={SUPPORTED_LOCALES.map((value) => ({
          value,
          label: t(`account.locales.${value}`),
        }))}
        selected={[active]}
        onToggle={chooseLocale}
      />
      <ChoiceChips
        legend={t('account.theme')}
        options={THEMES.map((value) => ({ value, label: t(`account.themes.${value}`) }))}
        selected={[theme]}
        onToggle={setTheme}
      />
    </ConsoleScreen>
  );
}
