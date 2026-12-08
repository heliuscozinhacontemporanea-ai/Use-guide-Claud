import { useTranslation } from 'react-i18next';
import { useMinuteClock } from '../../shared/hooks/useMinuteClock';
import { formatBusinessDate } from '../../shared/utils/businessDateTime';
import { capitalizeFirst } from '../../shared/utils/formatters';

/** "Terça-feira, 8 de dezembro" na hora de Brasília (conta da plataforma, AGENTS.md §1); vira à meia-noite. */
export function ConsoleToday() {
  const { i18n } = useTranslation();
  const now = useMinuteClock();
  const text = formatBusinessDate(new Date(now).toISOString(), i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return <>{capitalizeFirst(text, i18n.language)}</>;
}
